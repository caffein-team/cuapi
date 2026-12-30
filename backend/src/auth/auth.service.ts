import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { and, desc, eq, isNull } from "drizzle-orm";
import { OAuth2Client } from "google-auth-library";
import { generateOtp, hashOtp, hashPassword, slugify, verifyPassword } from "../common/crypto.util";
import { nowIso } from "../common/dates";
import { ALL_PERMISSIONS } from "../common/permissions";
import { DbService } from "../db/db.service";
import { auditLogs, emailOtps, roles, tenants, users } from "../db/schema";
import type { GoogleAuthDto, LoginDto, RegisterDto, ResendOtpDto, VerifyOtpDto } from "./dto";
import { EmailService } from "./email.service";

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  constructor(
    private readonly dbService: DbService,
    private readonly jwt: JwtService,
    private readonly email: EmailService,
  ) {}

  private get db() {
    return this.dbService.db;
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const [existing] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      if (existing.status === "pending") {
        const otp = await this.issueOtp(existing.id, existing.email, existing.name);
        return {
          email,
          requiresVerification: true,
          message: "Email sudah terdaftar namun belum aktif. Kami mengirim ulang kode OTP baru.",
          devCode: otp.devCode,
        };
      }
      throw new ConflictException({ pesan: "Email sudah terdaftar. Silakan masuk atau gunakan email lain." });
    }

    const now = nowIso();
    const tenantId = this.dbService.raw.transaction(() => {
      const [tenant] = this.db
        .insert(tenants)
        .values({ name: dto.companyName.trim(), slug: slugify(dto.companyName), plan: "free", subscriptionStatus: "active", createdAt: now, updatedAt: now })
        .returning()
        .all();
      const [adminRole] = this.db
        .insert(roles)
        .values({
          tenantId: tenant.id,
          name: "Admin Perusahaan",
          description: "Akses penuh ke seluruh fitur dan pengaturan perusahaan.",
          permissions: JSON.stringify(ALL_PERMISSIONS),
          isSystem: true,
          createdAt: now,
        })
        .returning()
        .all();
      this.createStaffRole(tenant.id, now);
      this.db
        .insert(users)
        .values({
          tenantId: tenant.id,
          roleId: adminRole.id,
          name: dto.name.trim(),
          email,
          passwordHash: hashPassword(dto.password),
          isTenantAdmin: true,
          status: "pending",
          createdAt: now,
          updatedAt: now,
        })
        .run();
      this.db.insert(auditLogs).values({ tenantId: tenant.id, action: "tenant.registered", detail: `Workspace ${tenant.name} dibuat`, createdAt: now }).run();
      return tenant.id;
    })();

    void tenantId;
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    const otp = await this.issueOtp(user.id, email, user.name);
    return {
      email,
      requiresVerification: true,
      message: otp.sent ? "Kode verifikasi telah dikirim ke email Anda." : "Kode verifikasi dibuat. Email SMTP belum dikonfigurasi sehingga kode ditampilkan di sini.",
      devCode: otp.devCode,
      expiresInSeconds: OTP_TTL_MS / 1000,
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) throw new NotFoundException({ pesan: "Akun tidak ditemukan." });
    if (user.status !== "pending") throw new BadRequestException({ pesan: "Akun tidak menunggu verifikasi. Silakan masuk." });

    const [otp] = await this.db
      .select()
      .from(emailOtps)
      .where(and(eq(emailOtps.userId, user.id), eq(emailOtps.purpose, "verify_email"), isNull(emailOtps.usedAt)))
      .orderBy(desc(emailOtps.id))
      .limit(1)
      .all();
    if (!otp) throw new BadRequestException({ pesan: "Kode OTP tidak ditemukan. Minta kirim ulang kode.", code: "OTP_NOT_FOUND" });
    if (new Date(otp.expiresAt).getTime() < Date.now()) {
      throw new BadRequestException({ pesan: "Kode OTP sudah kedaluwarsa. Minta kode baru.", code: "OTP_EXPIRED" });
    }
    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      throw new BadRequestException({ pesan: "Terlalu banyak percobaan. Minta kode OTP baru.", code: "OTP_LOCKED" });
    }
    if (otp.codeHash !== hashOtp(dto.code.trim(), email)) {
      this.db.update(emailOtps).set({ attempts: otp.attempts + 1 }).where(eq(emailOtps.id, otp.id)).run();
      throw new BadRequestException({ pesan: "Kode OTP salah. Periksa kembali kode Anda.", code: "OTP_INVALID" });
    }

    const now = nowIso();
    this.dbService.raw.transaction(() => {
      const consumed = this.db.update(emailOtps).set({ usedAt: now })
        .where(and(eq(emailOtps.id, otp.id), isNull(emailOtps.usedAt))).run();
      if (!consumed.changes) throw new BadRequestException({ pesan: "Kode OTP sudah tidak berlaku." });
      const activated = this.db.update(users).set({ status: "active", emailVerifiedAt: now, lastLoginAt: now, updatedAt: now })
        .where(and(eq(users.id, user.id), eq(users.status, "pending"))).run();
      if (!activated.changes) throw new BadRequestException({ pesan: "Akun tidak menunggu verifikasi." });
      this.db.insert(auditLogs).values({ tenantId: user.tenantId!, userId: user.id, action: "auth.email_verified", detail: "Email terverifikasi dan akun aktif", createdAt: now }).run();
    })();
    return this.authPayload(user.id);
  }

  async resendOtp(dto: ResendOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) throw new NotFoundException({ pesan: "Email belum terdaftar." });
    if (user.status === "active") throw new BadRequestException({ pesan: "Akun sudah aktif. Silakan masuk." });
    if (user.status !== "pending") throw new ForbiddenException({ pesan: "Akun tidak dapat diaktifkan. Hubungi admin." });
    const otp = await this.issueOtp(user.id, email, user.name);
    return {
      message: otp.sent ? "Kode OTP baru telah dikirim ke email Anda." : "Kode OTP baru dibuat (mode pengembangan, lihat kode di bawah).",
      devCode: otp.devCode,
      expiresInSeconds: OTP_TTL_MS / 1000,
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !verifyPassword(dto.password, user.passwordHash)) {
      throw new UnauthorizedException({ pesan: "Email atau kata sandi salah." });
    }
    if (user.status === "pending") {
      throw new ForbiddenException({ pesan: "Akun belum aktif. Verifikasi email dengan kode OTP terlebih dahulu.", code: "EMAIL_NOT_VERIFIED" });
    }
    if (user.status !== "active") throw new ForbiddenException({ pesan: "Akun dinonaktifkan. Hubungi admin perusahaan." });
    this.db.update(users).set({ lastLoginAt: nowIso() }).where(eq(users.id, user.id)).run();
    return this.authPayload(user.id);
  }

  async google(dto: GoogleAuthDto) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) throw new ServiceUnavailableException({ pesan: "Login Google belum dikonfigurasi di server (GOOGLE_CLIENT_ID kosong)." });
    const client = new OAuth2Client(clientId);
    let payload: { email?: string; name?: string; picture?: string; sub?: string; email_verified?: boolean } | undefined;
    try {
      const ticket = await client.verifyIdToken({ idToken: dto.credential, audience: clientId });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException({ pesan: "Token Google tidak valid atau sudah kedaluwarsa." });
    }
    if (!payload?.email || !payload.sub || payload.email_verified !== true)
      throw new UnauthorizedException({ pesan: "Gunakan akun Google dengan email terverifikasi." });
    const email = payload.email.toLowerCase();
    const now = nowIso();
    const [existing] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);

    if (existing) {
      if (existing.status !== "active") throw new ForbiddenException({ pesan: existing.status === "pending" ? "Selesaikan verifikasi OTP email sebelum menghubungkan Google." : "Akun dinonaktifkan. Hubungi admin perusahaan." });
      if (existing.googleId && existing.googleId !== payload.sub)
        throw new UnauthorizedException({ pesan: "Identitas Google tidak cocok dengan akun ini." });
      this.db
        .update(users)
        .set({
          googleId: payload.sub,
          provider: existing.passwordHash ? existing.provider : "google",
          status: "active",
          emailVerifiedAt: existing.emailVerifiedAt ?? now,
          lastLoginAt: now,
          updatedAt: now,
        })
        .where(eq(users.id, existing.id))
        .run();
      return this.authPayload(existing.id);
    }

    if (!dto.companyName?.trim()) {
      throw new BadRequestException({ pesan: "Nama perusahaan diperlukan untuk membuat workspace baru.", code: "GOOGLE_ONBOARDING_REQUIRED" });
    }
    const userId = this.dbService.raw.transaction(() => {
      const [tenant] = this.db
        .insert(tenants)
        .values({ name: dto.companyName!.trim(), slug: slugify(dto.companyName!), plan: "free", subscriptionStatus: "active", createdAt: now, updatedAt: now })
        .returning()
        .all();
      const [adminRole] = this.db
        .insert(roles)
        .values({
          tenantId: tenant.id,
          name: "Admin Perusahaan",
          description: "Akses penuh ke seluruh fitur dan pengaturan perusahaan.",
          permissions: JSON.stringify(ALL_PERMISSIONS),
          isSystem: true,
          createdAt: now,
        })
        .returning()
        .all();
      this.createStaffRole(tenant.id, now);
      const [created] = this.db
        .insert(users)
        .values({
          tenantId: tenant.id,
          roleId: adminRole.id,
          name: payload!.name?.trim() || email.split("@")[0],
          email,
          passwordHash: null,
          provider: "google",
          googleId: payload!.sub,
          isTenantAdmin: true,
          status: "active",
          emailVerifiedAt: now,
          lastLoginAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .returning()
        .all();
      this.db.insert(auditLogs).values({ tenantId: tenant.id, userId: created.id, action: "tenant.registered", detail: `Workspace ${tenant.name} dibuat via Google`, createdAt: now }).run();
      return created.id;
    })();
    return this.authPayload(userId);
  }

  async me(userId: number) {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user || !user.tenantId) throw new UnauthorizedException({ pesan: "Akun tidak ditemukan." });
    const [tenant] = await this.db.select().from(tenants).where(eq(tenants.id, user.tenantId)).limit(1);
    const { roleName, permissions } = await this.resolveRole(user);
    return {
      user: { ...this.publicUser(user, tenant!), roleName, permissions },
      tenant: this.publicTenant(tenant!),
    };
  }

  private createStaffRole(tenantId: number, createdAt: string) {
    this.db.insert(roles).values({
      tenantId, createdAt, name: "Staf", description: "Melihat ringkasan dan performa kampanye.",
      permissions: JSON.stringify(["dashboard:view", "campaigns:view"]),
    }).run();
  }

  private async resolveRole(user: typeof users.$inferSelect) {
    if (user.isTenantAdmin) return { roleName: "Admin Perusahaan", permissions: [...ALL_PERMISSIONS] as string[] };
    let permissions: string[] = [];
    let roleName = "Tanpa peran";
    if (user.roleId) {
      const [role] = await this.db.select().from(roles).where(eq(roles.id, user.roleId)).limit(1);
      if (role) {
        roleName = role.name;
        try {
          permissions = JSON.parse(role.permissions) as string[];
        } catch {
          permissions = [];
        }
      }
    }
    return { roleName, permissions };
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw new NotFoundException({ pesan: "Akun tidak ditemukan." });
    if (user.passwordHash && !verifyPassword(currentPassword || "", user.passwordHash)) {
      throw new BadRequestException({ pesan: "Kata sandi saat ini salah." });
    }
    if (newPassword.length < 8) throw new BadRequestException({ pesan: "Kata sandi baru minimal 8 karakter." });
    this.db.update(users).set({ passwordHash: hashPassword(newPassword), updatedAt: nowIso() }).where(eq(users.id, userId)).run();
    return { message: "Kata sandi berhasil diperbarui." };
  }

  private async issueOtp(userId: number, email: string, name: string) {
    const now = nowIso();
    this.db
      .update(emailOtps)
      .set({ usedAt: now })
      .where(and(eq(emailOtps.userId, userId), eq(emailOtps.purpose, "verify_email"), isNull(emailOtps.usedAt)))
      .run();
    const code = generateOtp();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
    this.db.insert(emailOtps).values({ userId, purpose: "verify_email", codeHash: hashOtp(code, email), expiresAt, createdAt: now }).run();
    const result = await this.email.sendOtp(email, name, code);
    return { sent: result.sent, devCode: result.sent ? undefined : code };
  }

  async authPayload(userId: number) {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    const [tenant] = await this.db.select().from(tenants).where(eq(tenants.id, user.tenantId!)).limit(1);
    const { roleName, permissions } = await this.resolveRole(user);
    const token = await this.jwt.signAsync({ sub: user.id, tid: user.tenantId, adm: user.isTenantAdmin });
    return {
      token,
      user: { ...this.publicUser(user, tenant!), roleName, permissions },
      tenant: this.publicTenant(tenant),
    };
  }

  private publicUser(user: typeof users.$inferSelect, tenant: typeof tenants.$inferSelect) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      provider: user.provider,
      isTenantAdmin: user.isTenantAdmin,
      status: user.status,
      createdAt: user.createdAt,
    };
  }

  private publicTenant(tenant: typeof tenants.$inferSelect) {
    return {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      plan: tenant.plan,
      subscriptionStatus: tenant.subscriptionStatus,
      subscriptionEndsAt: tenant.subscriptionEndsAt,
      createdAt: tenant.createdAt,
    };
  }
}
