import { Body, Controller, Get, Headers, Param, Post } from "@nestjs/common";
import { CurrentUser, Public, RequirePermissions, type AuthUser } from "../common/decorators";
import { CheckoutDto } from "./billing.dto";
import { BillingService } from "./billing.service";

@Controller()
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Public()
  @Get("billing/plans")
  plans() {
    return this.billing.plans();
  }

  @Get("billing/subscription")
  @RequirePermissions("billing:manage")
  subscription(@CurrentUser() user: AuthUser) {
    return this.billing.subscription(user.tenantId);
  }

  @Post("billing/checkout")
  @RequirePermissions("billing:manage")
  checkout(@CurrentUser() user: AuthUser, @Body() dto: CheckoutDto) {
    return this.billing.checkout(user.tenantId, user.id, dto.plan, dto.cycle);
  }

  @Post("billing/simulate/:externalId")
  @RequirePermissions("billing:manage")
  simulate(@CurrentUser() user: AuthUser, @Param("externalId") externalId: string) {
    return this.billing.simulatePay(user.tenantId, user.id, externalId);
  }

  @Post("billing/invoices/:externalId/refresh")
  @RequirePermissions("billing:manage")
  refresh(@CurrentUser() user: AuthUser, @Param("externalId") externalId: string) {
    return this.billing.refreshInvoice(user.tenantId, externalId);
  }

  @Post("billing/cancel")
  @RequirePermissions("billing:manage")
  cancel(@CurrentUser() user: AuthUser) {
    return this.billing.cancel(user.tenantId, user.id);
  }

  @Public()
  @Post("webhooks/xendit")
  xenditWebhook(@Body() body: Record<string, unknown>, @Headers("x-callback-token") token?: string) {
    return this.billing.handleXenditWebhook(body, token);
  }
}
