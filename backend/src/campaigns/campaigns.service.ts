import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { AdsService } from "../ads/ads.service";
import { AnalyticsService } from "../analytics/analytics.service";
import { nowIso, resolvePeriod } from "../common/dates";
import { DbService } from "../db/db.service";
import { adAccounts, auditLogs, campaigns } from "../db/schema";

@Injectable()
export class CampaignsService {
  constructor(
    private readonly dbService: DbService,
    private readonly analytics: AnalyticsService,
    private readonly ads: AdsService,
  ) {}

  private get db() {
    return this.dbService.db;
  }

  async list(tenantId: number, query: { from?: string; to?: string; platform?: string; accountId?: string; status?: string; search?: string }) {
    const period = resolvePeriod(query.from, query.to);
    const platform = ["meta", "google", "tiktok"].includes(query.platform || "") ? query.platform : undefined;
    const accountId = query.accountId ? Number(query.accountId) : undefined;
    const rows = this.analytics.campaignPerformance(tenantId, period.from, period.to, {
      platform,
      accountId: Number.isFinite(accountId) ? accountId : undefined,
      status: query.status && ["ACTIVE", "PAUSED", "ENDED"].includes(query.status) ? query.status : undefined,
      search: query.search?.trim() || undefined,
    });
    const accounts = await this.db.select({ id: adAccounts.id, name: adAccounts.name, platform: adAccounts.platform }).from(adAccounts).where(eq(adAccounts.tenantId, tenantId)).all();
    const platformRows = this.analytics.platformBreakdown(tenantId, period, platform);
    return {
      mode: this.ads.mode,
      periode: { from: period.from, to: period.to, label: period.label, days: period.days },
      campaigns: rows,
      accounts,
      platformSummary: platformRows,
      total: rows.length,
      totalSpend: rows.reduce((s, r) => s + r.spend, 0),
      totalRevenue: rows.reduce((s, r) => s + r.revenue, 0),
    };
  }

  async detail(tenantId: number, id: number, query: { from?: string; to?: string }) {
    const detail = this.analytics.campaignDetail(tenantId, id, query);
    if (!detail) throw new NotFoundException({ pesan: "Kampanye tidak ditemukan." });
    return detail;
  }

  async update(tenantId: number, userId: number, id: number, dto: { status?: "ACTIVE" | "PAUSED"; dailyBudget?: number }) {
    const [campaign] = await this.db.select().from(campaigns).where(and(eq(campaigns.id, id), eq(campaigns.tenantId, tenantId))).limit(1);
    if (!campaign) throw new NotFoundException({ pesan: "Kampanye tidak ditemukan." });
    if (dto.status === undefined && dto.dailyBudget === undefined) throw new BadRequestException({ pesan: "Tidak ada perubahan yang dikirim." });
    const [account] = await this.db.select().from(adAccounts).where(eq(adAccounts.id, campaign.adAccountId)).limit(1);
    const now = nowIso();

    if (this.ads.mode === "live" && account && (account.source === "live" || account.accessTokenEnc)) {
      if (dto.status && dto.status !== campaign.status) {
        await this.ads.applyAction(account, campaign, { type: dto.status === "PAUSED" ? "pause" : "activate" });
      }
      if (dto.dailyBudget !== undefined && dto.dailyBudget !== campaign.dailyBudget) {
        await this.ads.applyAction(account, campaign, { type: "update_budget", newDailyBudget: dto.dailyBudget });
      }
    }

    await this.db
      .update(campaigns)
      .set({
        status: dto.status ?? campaign.status,
        dailyBudget: dto.dailyBudget ?? campaign.dailyBudget,
        updatedAt: now,
      })
      .where(eq(campaigns.id, id));
    this.db.insert(auditLogs).values({
      tenantId,
      userId,
      action: "campaign.manual_update",
      detail: `Kampanye "${campaign.name}" diubah manual: ${JSON.stringify({ status: dto.status ?? campaign.status, dailyBudget: dto.dailyBudget ?? campaign.dailyBudget })}`,
      createdAt: now,
    }).run();
    return {
      message: "Kampanye berhasil diperbarui.",
      campaign: { id, status: dto.status ?? campaign.status, dailyBudget: dto.dailyBudget ?? campaign.dailyBudget },
    };
  }
}
