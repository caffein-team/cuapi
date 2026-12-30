import { Controller, Get, Query } from "@nestjs/common";
import { AnalyticsService } from "../analytics/analytics.service";
import { CurrentUser, RequirePermissions, type AuthUser } from "../common/decorators";

@Controller("dashboard")
export class DashboardController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get("summary")
  @RequirePermissions("dashboard:view")
  summary(@CurrentUser() user: AuthUser, @Query("from") from?: string, @Query("to") to?: string, @Query("platform") platform?: string) {
    return this.analytics.summary(user.tenantId, { from, to, platform });
  }
}
