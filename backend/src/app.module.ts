import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { AccountsModule } from "./accounts/accounts.module";
import { AdsModule } from "./ads/ads.service";
import { AgentModule } from "./agent/agent.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { AuthModule } from "./auth/auth.module";
import { BillingModule } from "./billing/billing.module";
import { CampaignsModule } from "./campaigns/campaigns.module";
import { JwtAuthGuard, PermissionsGuard } from "./common/guards";
import { DashboardModule } from "./dashboard/dashboard.module";
import { DbModule } from "./db/db.service";
import { ReportsModule } from "./reports/reports.module";
import { TeamModule } from "./team/team.module";
import { CrmController } from "./crm/crm.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: [".env", ".env.local"] }),
    DbModule,
    AdsModule,
    AnalyticsModule,
    AuthModule,
    TeamModule,
    AccountsModule,
    DashboardModule,
    CampaignsModule,
    ReportsModule,
    AgentModule,
    BillingModule,
  ],
  controllers: [CrmController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
