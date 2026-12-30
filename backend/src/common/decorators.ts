import { SetMetadata, createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

export const IS_PUBLIC_KEY = "cuapi:isPublic";
export const PERMISSIONS_KEY = "cuapi:permissions";
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
export const RequirePermissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);

export type AuthUser = {
  id: number;
  tenantId: number;
  name: string;
  email: string;
  isTenantAdmin: boolean;
  roleId: number | null;
  roleName: string | null;
  permissions: string[];
};

export type AuthedRequest = Request & { user?: AuthUser };

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const req = ctx.switchToHttp().getRequest<AuthedRequest>();
  return req.user!;
});
