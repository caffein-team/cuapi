import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { createHash, randomBytes } from "node:crypto";
import { AuthService } from "../auth/auth.service";
import { EmailService } from "../auth/email.service";
import { hashPassword } from "../common/crypto.util";
import { nowIso } from "../common/dates";
import { CurrentUser, Public, RequirePermissions, type AuthUser } from "../common/decorators";
import { DbService } from "../db/db.service";
import { auditLogs, invites, roles, tenants, users } from "../db/schema";
import { AcceptDto, InviteDto, TokenDto } from "./team.dto";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const invalid = () =>
  new BadRequestException({ pesan: "Undangan tidak berlaku atau sudah kedaluwarsa. Minta admin mengirim ulang." });

@Controller("invitations")
@RequirePermissions("team:manage")
export class InviteController {
  constructor(
    private readonly store: DbService,
    private readonly mail: EmailService,
    private readonly auth: AuthService,
  ) {}
  private get db() {
    return this.store.db;
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.db
      .select({
        id: invites.id,
        email: invites.email,
        roleName: invites.roleName,
        status: invites.status,
        sentAt: invites.sentAt,
        expiresAt: invites.expiresAt,
      })
      .from(invites)
      .where(eq(invites.tenantId, user.tenantId))
      .orderBy(desc(invites.sentAt))
      .all()
      .map((row) => ({ ...row, status: row.status === "pending" && row.expiresAt <= nowIso() ? "expired" : row.status }));
  }

  private pending(user: AuthUser, id: number) {
    const row = this.db
      .select()
      .from(invites)
      .where(and(eq(invites.id, id), eq(invites.tenantId, user.tenantId), eq(invites.status, "pending")))
      .get();
    if (!row) throw new NotFoundException({ pesan: "Undangan tidak tersedia." });
    return row;
  }

  @Delete(":id")
  cancel(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    const row = this.pending(user, id);
    this.db.update(invites).set({ status: "cancelled" }).where(eq(invites.id, id)).run();
    this.audit(user, "cancelled", row.email);
    return { message: "Undangan dibatalkan." };
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: InviteDto) {
    return this.send(user, dto.email.trim().toLowerCase(), dto.roleId);
  }

  @Post(":id/resend")
  resend(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    const row = this.pending(user, id);
    return this.send(user, row.email, row.roleId, row);
  }

  private audit(user: Pick<AuthUser, "tenantId" | "id">, action: string, email: string) {
    this.db
      .insert(auditLogs)
      .values({
        tenantId: user.tenantId,
        userId: user.id,
        action: `team.invite_${action}`,
        detail: email,
        createdAt: nowIso(),
      })
      .run();
  }

  private async send(user: AuthUser, email: string, roleId: number | null, previous?: typeof invites.$inferSelect) {
    const { tenantId } = user;
    const role =
      roleId &&
      this.db
        .select()
        .from(roles)
        .where(and(eq(roles.id, roleId), eq(roles.tenantId, tenantId)))
        .get();
    if (!role || role.isSystem) throw new BadRequestException({ pesan: "Pilih peran anggota di perusahaan Anda." });
    if (this.db.select().from(users).where(eq(users.email, email)).get())
      throw new ConflictException({ pesan: "Email sudah terdaftar." });
    const company = this.db.select().from(tenants).where(eq(tenants.id, tenantId)).get()!;
    const token = randomBytes(32).toString("base64url");
    const site = process.env.FRONTEND_URL || "http://localhost:3000";
    if (process.env.NODE_ENV === "production" && !site.startsWith("https://"))
      throw new ServiceUnavailableException({ pesan: "Atur FRONTEND_URL HTTPS untuk undangan." });
    const link = new URL(`/undangan#${token}`, site).href;
    const values = {
      tenantId,
      email,
      roleId: role.id,
      roleName: role.name,
      tokenHash: digest(token),
      sentAt: nowIso(),
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    };
    const saved = previous
      ? this.db.update(invites).set(values).where(eq(invites.id, previous.id)).returning().get()
      : this.db.insert(invites).values(values).onConflictDoNothing().returning().get();
    if (!saved)
      throw new ConflictException({ pesan: "Sudah ada undangan untuk email ini. Gunakan Kirim ulang di halaman Undangan." });
    let delivery;
    try {
      delivery = await this.mail.sendInvite(email, company.name, role.name, link);
    } catch (error) {
      const same = and(eq(invites.tokenHash, values.tokenHash), eq(invites.status, "pending"));
      if (previous) this.db.update(invites).set(previous).where(same).run();
      else this.db.delete(invites).where(same).run();
      throw error;
    }
    this.audit(user, previous ? "resent" : "sent", email);
    return { id: saved.id, ...delivery };
  }

  private resolve(token: string) {
    const row = this.db
      .select()
      .from(invites)
      .where(and(eq(invites.tokenHash, digest(token)), eq(invites.status, "pending")))
      .get();
    if (!row || row.expiresAt <= nowIso() || !row.roleId) throw invalid();
    const role = this.db
      .select()
      .from(roles)
      .where(and(eq(roles.id, row.roleId), eq(roles.tenantId, row.tenantId)))
      .get();
    if (!role || role.isSystem) throw invalid();
    if (this.db.select().from(users).where(eq(users.email, row.email)).get())
      throw new ConflictException({ pesan: "Email sudah terdaftar. Hubungi admin perusahaan." });
    return { ...row, roleName: role.name };
  }

  @Public()
  @RequirePermissions()
  @Post("preview")
  preview(@Body() body: TokenDto) {
    const { tenantId, email, roleName, expiresAt } = this.resolve(body.token);
    const company = this.db.select().from(tenants).where(eq(tenants.id, tenantId)).get()!;
    return { email, roleName, company: company.name, expiresAt };
  }

  @Public()
  @RequirePermissions()
  @Post("accept")
  accept(@Body() body: AcceptDto) {
    const name = body.name.trim();
    if (!name) throw new BadRequestException({ pesan: "Nama wajib diisi." });
    const id = this.store.raw
      .transaction(() => {
        const invite = this.resolve(body.token);
        const { email, tenantId, roleId } = invite;
        const now = nowIso();
        this.db.update(invites).set({ status: "accepted" }).where(eq(invites.id, invite.id)).run();
        const member = this.db
          .insert(users)
          .values({
            tenantId,
            roleId,
            name,
            email,
            passwordHash: hashPassword(body.password),
            provider: "local",
            isTenantAdmin: false,
            status: "active",
            emailVerifiedAt: now,
            lastLoginAt: now,
            createdAt: now,
            updatedAt: now,
          })
          .returning()
          .get();
        this.audit({ tenantId, id: member.id }, "accepted", email);
        return member.id;
      })
      .immediate();
    return this.auth.authPayload(id);
  }
}
