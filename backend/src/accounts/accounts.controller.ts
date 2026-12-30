import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { CurrentUser, RequirePermissions, type AuthUser } from "../common/decorators";
import { CreateAccountDto, SyncAccountDto, UpdateAccountDto } from "./accounts.dto";
import { AccountsService } from "./accounts.service";

@Controller("accounts")
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @RequirePermissions("accounts:view")
  list(@CurrentUser() user: AuthUser) {
    return this.accounts.list(user.tenantId);
  }

  @Post()
  @RequirePermissions("accounts:manage")
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAccountDto) {
    return this.accounts.create(user.tenantId, user.id, dto);
  }

  @Post("sync-all")
  @RequirePermissions("campaigns:sync")
  syncAll(@CurrentUser() user: AuthUser) {
    return this.accounts.syncAll(user.tenantId);
  }

  @Patch(":id")
  @RequirePermissions("accounts:manage")
  update(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number, @Body() dto: UpdateAccountDto) {
    return this.accounts.update(user.tenantId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermissions("accounts:manage")
  remove(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.accounts.remove(user.tenantId, user.id, id);
  }

  @Post(":id/sync")
  @RequirePermissions("campaigns:sync")
  sync(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number, @Body() dto: SyncAccountDto) {
    return this.accounts.sync(user.tenantId, id, dto);
  }
}
