import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { eq } from "drizzle-orm";
import { DbService } from "../db/db.service";
import { roles, users } from "../db/schema";
import { IS_PUBLIC_KEY, PERMISSIONS_KEY, type AuthUser, type AuthedRequest } from "./decorators";
import { ALL_PERMISSIONS } from "./permissions";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly dbService: DbService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new UnauthorizedException({ pesan: "Sesi tidak ditemukan. Silakan masuk kembali." });

    let payload: { sub: number };
    try {
      payload = await this.jwt.verifyAsync(header.slice(7));
    } catch {
      throw new UnauthorizedException({ pesan: "Sesi sudah berakhir. Silakan masuk kembali." });
    }

    const [user] = await this.dbService.db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
    if (!user || !user.tenantId) throw new UnauthorizedException({ pesan: "Akun tidak ditemukan." });
    if (user.status !== "active") throw new ForbiddenException({ pesan: "Akun Anda tidak aktif. Hubungi admin perusahaan." });

    let permissions: string[] = [];
    let roleName: string | null = null;
    if (user.isTenantAdmin) {
      permissions = [...ALL_PERMISSIONS];
      roleName = "Admin Perusahaan";
    } else if (user.roleId) {
      const [role] = await this.dbService.db.select().from(roles).where(eq(roles.id, user.roleId)).limit(1);
      if (role) {
        roleName = role.name;
        try {
          permissions = JSON.parse(role.permissions) as string[];
        } catch {
          permissions = [];
        }
      }
    }

    const authUser: AuthUser = {
      id: user.id,
      tenantId: user.tenantId,
      name: user.name,
      email: user.email,
      isTenantAdmin: user.isTenantAdmin,
      roleId: user.roleId,
      roleName,
      permissions,
    };
    req.user = authUser;
    return true;
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);
    if (!required?.length) return true;
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const user = req.user;
    if (!user) return false;
    if (user.isTenantAdmin) return true;
    const allowed = required.every((p) => user.permissions.includes(p));
    if (!allowed) throw new ForbiddenException({ pesan: "Anda tidak memiliki izin untuk melakukan aksi ini." });
    return true;
  }
}
