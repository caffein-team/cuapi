import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put } from "@nestjs/common";
import { AuthService } from "../auth/auth.service";
import { CurrentUser, RequirePermissions, type AuthUser } from "../common/decorators";
import { PERMISSIONS } from "../common/permissions";
import { CreateRoleDto, UpdateProfileDto, UpdateRoleDto, UpdateStaffDto } from "./team.dto";
import { TeamService } from "./team.service";

@Controller()
export class TeamController {
  constructor(
    private readonly team: TeamService,
    private readonly auth: AuthService,
  ) {}

  @Get("profile")
  profile(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @Put("profile")
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.team.updateProfile(user, dto);
  }

  @Get("permissions")
  permissions() {
    return { permissions: PERMISSIONS };
  }

  @Get("team")
  @RequirePermissions("team:manage")
  listTeam(@CurrentUser() user: AuthUser) {
    return this.team.listTeam(user.tenantId);
  }

  @Patch("team/:id")
  @RequirePermissions("team:manage")
  updateStaff(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number, @Body() dto: UpdateStaffDto) {
    return this.team.updateStaff(user.tenantId, user, id, dto);
  }

  @Delete("team/:id")
  @RequirePermissions("team:manage")
  deleteStaff(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.team.deleteStaff(user.tenantId, user, id);
  }

  @Post("roles")
  @RequirePermissions("team:manage")
  createRole(@CurrentUser() user: AuthUser, @Body() dto: CreateRoleDto) {
    return this.team.createRole(user.tenantId, user, dto);
  }

  @Patch("roles/:id")
  @RequirePermissions("team:manage")
  updateRole(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number, @Body() dto: UpdateRoleDto) {
    return this.team.updateRole(user.tenantId, user, id, dto);
  }

  @Delete("roles/:id")
  @RequirePermissions("team:manage")
  deleteRole(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.team.deleteRole(user.tenantId, user, id);
  }
}
