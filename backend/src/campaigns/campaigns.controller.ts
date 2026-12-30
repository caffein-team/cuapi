import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query } from "@nestjs/common";
import { CurrentUser, RequirePermissions, type AuthUser } from "../common/decorators";
import { UpdateCampaignDto } from "./campaigns.dto";
import { CampaignsService } from "./campaigns.service";

@Controller("campaigns")
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  @RequirePermissions("campaigns:view")
  list(
    @CurrentUser() user: AuthUser,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("platform") platform?: string,
    @Query("accountId") accountId?: string,
    @Query("status") status?: string,
    @Query("search") search?: string,
  ) {
    return this.campaignsService.list(user.tenantId, { from, to, platform, accountId, status, search });
  }

  @Get(":id")
  @RequirePermissions("campaigns:view")
  detail(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number, @Query("from") from?: string, @Query("to") to?: string) {
    return this.campaignsService.detail(user.tenantId, id, { from, to });
  }

  @Patch(":id")
  @RequirePermissions("campaigns:manage")
  update(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number, @Body() dto: UpdateCampaignDto) {
    return this.campaignsService.update(user.tenantId, user.id, id, dto);
  }
}
