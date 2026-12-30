import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq, ne } from "drizzle-orm";
import { AuthService } from "../auth/auth.service";
import type { AuthUser } from "../common/decorators";
import { removeAvatar } from "./avatar.controller";
import { nowIso } from "../common/dates";
import { ALL_PERMISSIONS, PERMISSIONS } from "../common/permissions";
import { DbService } from "../db/db.service";
import { auditLogs, invites, roles, tenants, users } from "../db/schema";
import type { CreateRoleDto, UpdateProfileDto, UpdateRoleDto, UpdateStaffDto } from "./team.dto";

@Injectable()
export class TeamService {
  constructor(
    private readonly dbService: DbService,
    private readonly auth: AuthService,
  ) {}

  private get db() {
    return this.dbService.db;
  }

  private cleanPermissions(input: string[]): string[] {
    const unique = [...new Set(input)].filter((p) => (ALL_PERMISSIONS as string[]).includes(p));
    return ALL_PERMISSIONS.filter((p) => unique.includes(p));
  }

  async listTeam(tenantId: number) {
    const members = await this.db.select().from(users).where(eq(users.tenantId, tenantId)).all();
    const tenantRoles = await this.db.select().from(roles).where(eq(roles.tenantId, tenantId)).all();
    return {
      members: members.map((u) => {
        const role = tenantRoles.find((r) => r.id === u.roleId);
        return {
          id: u.id,
          name: u.name,
          avatarUrl: u.avatarUrl,
          email: u.email,
          isTenantAdmin: u.isTenantAdmin,
          roleId: u.isTenantAdmin ? null : u.roleId,
          roleName: u.isTenantAdmin ? "Admin Perusahaan" : (role?.name ?? "Tanpa peran"),
          permissions: u.isTenantAdmin ? [...ALL_PERMISSIONS] : safeParse(role?.permissions),
          status: u.status,
          provider: u.provider,
          lastLoginAt: u.lastLoginAt,
          createdAt: u.createdAt,
        };
      }),
      roles: tenantRoles.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        permissions: r.isSystem ? [...ALL_PERMISSIONS] : safeParse(r.permissions),
        isSystem: r.isSystem,
        memberCount: members.filter((u) => u.roleId === r.id && !u.isTenantAdmin).length,
      })),
      permissionCatalog: PERMISSIONS,
    };
  }

  async updateStaff(tenantId: number, actor: AuthUser, id: number, dto: UpdateStaffDto) {
    const [target] = await this.db.select().from(users).where(and(eq(users.id, id), eq(users.tenantId, tenantId))).limit(1);
    if (!target) throw new NotFoundException({ pesan: "Anggota tim tidak ditemukan." });
    if (target.isTenantAdmin && target.id !== actor.id) throw new ForbiddenException({ pesan: "Akun admin perusahaan tidak dapat diubah." });
    if (target.id === actor.id && (dto.roleId !== undefined || dto.status !== undefined)) {
      throw new BadRequestException({ pesan: "Anda tidak dapat mengubah peran atau status akun sendiri." });
    }
    let roleId = target.roleId;
    if (dto.roleId !== undefined) {
      if (dto.roleId === null) roleId = null;
      else {
        const [role] = await this.db.select().from(roles).where(and(eq(roles.id, dto.roleId), eq(roles.tenantId, tenantId))).limit(1);
        if (!role || role.isSystem) throw new BadRequestException({ pesan: "Pilih peran anggota di perusahaan ini." });
        roleId = role.id;
      }
    }
    const now = nowIso();
    await this.db
      .update(users)
      .set({
        name: dto.name?.trim() || target.name,
        roleId,
        status: dto.status ?? target.status,
        updatedAt: now,
      })
      .where(eq(users.id, id));
    this.db.insert(auditLogs).values({ tenantId, userId: actor.id, action: "team.member_updated", detail: `Akun ${target.email} diperbarui`, createdAt: now }).run();
    return this.listTeam(tenantId);
  }

  async deleteStaff(tenantId: number, actor: AuthUser, id: number) {
    const [target] = await this.db.select().from(users).where(and(eq(users.id, id), eq(users.tenantId, tenantId))).limit(1);
    if (!target) throw new NotFoundException({ pesan: "Anggota tim tidak ditemukan." });
    if (target.id === actor.id) throw new BadRequestException({ pesan: "Anda tidak dapat menghapus akun sendiri." });
    if (target.isTenantAdmin) throw new ForbiddenException({ pesan: "Admin perusahaan tidak dapat dihapus." });
    await this.db.delete(users).where(eq(users.id, id));
    await removeAvatar(target.avatarUrl);
    this.db.insert(auditLogs).values({ tenantId, userId: actor.id, action: "team.member_deleted", detail: `Akun staf ${target.email} dihapus`, createdAt: nowIso() }).run();
    return this.listTeam(tenantId);
  }

  async createRole(tenantId: number, actor: AuthUser, dto: CreateRoleDto) {
    const name = dto.name.trim();
    const [existing] = await this.db.select().from(roles).where(and(eq(roles.tenantId, tenantId), eq(roles.name, name))).limit(1);
    if (existing) throw new ConflictException({ pesan: "Nama peran sudah digunakan." });
    const now = nowIso();
    const [created] = await this.db
      .insert(roles)
      .values({
        tenantId,
        name,
        description: dto.description?.trim() ?? "",
        permissions: JSON.stringify(this.cleanPermissions(dto.permissions)),
        isSystem: false,
        createdAt: now,
      })
      .returning()
      .all();
    this.db.insert(auditLogs).values({ tenantId, userId: actor.id, action: "team.role_created", detail: `Peran ${name} dibuat`, createdAt: now }).run();
    return { message: "Peran berhasil dibuat.", roleId: created.id, ...(await this.listTeam(tenantId)) };
  }

  async updateRole(tenantId: number, actor: AuthUser, id: number, dto: UpdateRoleDto) {
    const [role] = await this.db.select().from(roles).where(and(eq(roles.id, id), eq(roles.tenantId, tenantId))).limit(1);
    if (!role) throw new NotFoundException({ pesan: "Peran tidak ditemukan." });
    if (role.isSystem) throw new ForbiddenException({ pesan: "Peran sistem tidak dapat diubah." });
    const name = dto.name?.trim() || role.name;
    if (name !== role.name) {
      const [duplicate] = await this.db.select().from(roles).where(and(eq(roles.tenantId, tenantId), eq(roles.name, name), ne(roles.id, id))).limit(1);
      if (duplicate) throw new ConflictException({ pesan: "Nama peran sudah digunakan." });
    }
    await this.db
      .update(roles)
      .set({
        name,
        description: dto.description !== undefined ? dto.description.trim() : role.description,
        permissions: dto.permissions ? JSON.stringify(this.cleanPermissions(dto.permissions)) : role.permissions,
      })
      .where(eq(roles.id, id));
    this.db.insert(auditLogs).values({ tenantId, userId: actor.id, action: "team.role_updated", detail: `Peran ${name} diperbarui`, createdAt: nowIso() }).run();
    return this.listTeam(tenantId);
  }

  async deleteRole(tenantId: number, actor: AuthUser, id: number) {
    const [role] = await this.db.select().from(roles).where(and(eq(roles.id, id), eq(roles.tenantId, tenantId))).limit(1);
    if (!role) throw new NotFoundException({ pesan: "Peran tidak ditemukan." });
    if (role.isSystem) throw new ForbiddenException({ pesan: "Peran sistem tidak dapat dihapus." });
    const assigned = await this.db.select().from(users).where(and(eq(users.tenantId, tenantId), eq(users.roleId, id))).limit(1);
    if (assigned.length) throw new BadRequestException({ pesan: "Peran masih dipakai oleh anggota tim. Pindahkan anggota terlebih dahulu." });
    if (this.db.select().from(invites).where(and(eq(invites.roleId,id),eq(invites.status,"pending"))).get()) {
      throw new BadRequestException({ pesan: "Batalkan undangan untuk peran ini terlebih dahulu." });
    }
    await this.db.delete(roles).where(eq(roles.id, id));
    this.db.insert(auditLogs).values({ tenantId, userId: actor.id, action: "team.role_deleted", detail: `Peran ${role.name} dihapus`, createdAt: nowIso() }).run();
    return this.listTeam(tenantId);
  }

  async updateProfile(user: AuthUser, dto: UpdateProfileDto) {
    const now = nowIso();
    if (dto.name?.trim()) {
      await this.db.update(users).set({ name: dto.name.trim(), updatedAt: now }).where(eq(users.id, user.id));
    }
    if (dto.companyName?.trim()) {
      if (!user.isTenantAdmin) throw new ForbiddenException({ pesan: "Hanya admin perusahaan yang dapat mengubah nama perusahaan." });
      await this.db.update(tenants).set({ name: dto.companyName.trim(), updatedAt: now }).where(eq(tenants.id, user.tenantId));
    }
    return this.auth.me(user.id);
  }
}

function safeParse(value: string | undefined | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}
