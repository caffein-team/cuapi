import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post } from "@nestjs/common";
import { CurrentUser, RequirePermissions, type AuthUser } from "../common/decorators";
import { CreateReportDto } from "./reports.dto";
import { ReportsService } from "./reports.service";

@Controller("reports")
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get()
  @RequirePermissions("reports:view")
  list(@CurrentUser() user: AuthUser) {
    return this.reports.list(user.tenantId);
  }

  @Get(":id/export")
  @RequirePermissions("reports:view")
  exportMarkdown(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.reports.exportMarkdown(user.tenantId, id);
  }

  @Get(":id")
  @RequirePermissions("reports:view")
  get(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.reports.get(user.tenantId, id);
  }

  @Post()
  @RequirePermissions("reports:manage")
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateReportDto) {
    return this.reports.create(user.tenantId, user.id, dto);
  }

  @Delete(":id")
  @RequirePermissions("reports:manage")
  remove(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.reports.remove(user.tenantId, user.id, id);
  }
}
