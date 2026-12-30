import { BadRequestException, Global, Injectable, Module } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { decryptSecret } from "../common/crypto.util";
import { addDays, isValidDate, nowIso, todayJakarta } from "../common/dates";
import { DbService } from "../db/db.service";
import { adAccounts, campaigns, metricsDaily, syncLogs, type AdAccount, type Campaign } from "../db/schema";
import { DEMO_CAMPAIGNS, demoDailyMetric } from "./demo-templates";
import { LIVE_PROVIDERS, type CampaignAction, type LiveAccount } from "./live-providers";

export type SyncResult = {
  accountId: number;
  platform: string;
  name: string;
  source: "demo" | "live";
  campaignsCount: number;
  metricsCount: number;
  message: string;
  syncedAt: string;
};

@Injectable()
export class AdsService {
  constructor(private readonly dbService: DbService) {}

  private get db() {
    return this.dbService.db;
  }

  get mode(): "demo" | "live" {
    return process.env.ADS_MODE === "live" ? "live" : "demo";
  }

  toLiveAccount(account: AdAccount): LiveAccount {
    return {
      ...account,
      accessToken: decryptSecret(account.accessTokenEnc),
      refreshToken: decryptSecret(account.refreshTokenEnc),
    };
  }

  async syncAccount(account: AdAccount, opts: { from?: string; to?: string } = {}): Promise<SyncResult> {
    if (this.mode === "live") return this.syncLive(account, opts);
    return this.syncDemo(account, opts);
  }

  private syncDemo(account: AdAccount, opts: { from?: string; to?: string }): SyncResult {
    const today = todayJakarta();
    const to = isValidDate(opts.to) ? opts.to : today;
    const from = isValidDate(opts.from) ? opts.from : addDays(to, -29);
    const now = nowIso();

    const result = this.dbService.raw.transaction(() => {
      let rows = this.db.select().from(campaigns).where(eq(campaigns.adAccountId, account.id)).all();
      let campaignsCount = 0;
      if (rows.length === 0) {
        const templates = DEMO_CAMPAIGNS.filter((t) => t.platform === account.platform);
        templates.forEach((t, index) => {
          this.db
            .insert(campaigns)
            .values({
              tenantId: account.tenantId,
              adAccountId: account.id,
              externalCampaignId: `demo_${account.platform}_${account.id}_${index + 1}`,
              name: t.name,
              objective: t.objective,
              status: t.status,
              dailyBudget: t.budget,
              startDate: addDays(today, -89),
              endDate: null,
              createdAt: now,
              updatedAt: now,
            })
            .run();
          campaignsCount += 1;
        });
        rows = this.db.select().from(campaigns).where(eq(campaigns.adAccountId, account.id)).all();
      }

      let metricsCount = 0;
      for (const c of rows) {
        for (let d = from; d <= to; d = addDays(d, 1)) {
          const metric = demoDailyMetric({
            campaignId: c.id,
            externalCampaignId: c.externalCampaignId,
            name: c.name,
            dailyBudget: c.dailyBudget,
            status: c.status,
            startDate: c.startDate,
            date: d,
          });
          if (!metric) continue;
          const row = {
            tenantId: account.tenantId,
            adAccountId: account.id,
            campaignId: c.id,
            platform: account.platform,
            date: d,
            impressions: metric.impressions,
            clicks: metric.clicks,
            spend: metric.spend,
            conversions: metric.conversions,
            conversionValue: metric.conversionValue,
            createdAt: `${d}T23:59:00.000Z`,
          };
          this.db
            .insert(metricsDaily)
            .values(row)
            .onConflictDoUpdate({
              target: [metricsDaily.campaignId, metricsDaily.date],
              set: {
                impressions: row.impressions,
                clicks: row.clicks,
                spend: row.spend,
                conversions: row.conversions,
                conversionValue: row.conversionValue,
              },
            })
            .run();
          metricsCount += 1;
        }
      }

      const message = `Mode demo: ${metricsCount} baris metrik untuk ${rows.length} kampanye disinkronkan (${from} s.d. ${to}).`;
      this.db.insert(syncLogs).values({
        tenantId: account.tenantId,
        adAccountId: account.id,
        status: "success",
        source: "demo",
        message,
        campaignsCount,
        metricsCount,
        createdAt: now,
      }).run();
      this.db
        .update(adAccounts)
        .set({ lastSyncedAt: now, status: "active", source: "demo", updatedAt: now })
        .where(eq(adAccounts.id, account.id))
        .run();
      return { campaignsCount: campaignsCount || rows.length, metricsCount, message };
    })();

    return {
      accountId: account.id,
      platform: account.platform,
      name: account.name,
      source: "demo",
      syncedAt: now,
      ...result,
    };
  }

  private async syncLive(account: AdAccount, opts: { from?: string; to?: string }): Promise<SyncResult> {
    const now = nowIso();
    const today = todayJakarta();
    const to = isValidDate(opts.to) ? opts.to : today;
    const from = isValidDate(opts.from) ? opts.from : addDays(to, -29);
    const provider = LIVE_PROVIDERS[account.platform];
    try {
      if (!provider) throw new Error(`Platform ${account.platform} belum didukung.`);
      const liveAccount = this.toLiveAccount(account);
      if (!liveAccount.accessToken) throw new Error("Access token belum diisi untuk akun ini.");

      const remoteCampaigns = await provider.fetchCampaigns(liveAccount);
      let campaignsCount = 0;
      this.dbService.raw.transaction(() => {
        for (const rc of remoteCampaigns) {
          const [existing] = this.db
            .select()
            .from(campaigns)
            .where(and(eq(campaigns.adAccountId, account.id), eq(campaigns.externalCampaignId, rc.externalId)))
            .limit(1)
            .all();
          if (existing) {
            this.db
              .update(campaigns)
              .set({ name: rc.name, objective: rc.objective, status: rc.status, dailyBudget: rc.dailyBudget, startDate: rc.startDate, endDate: rc.endDate, updatedAt: now })
              .where(eq(campaigns.id, existing.id))
              .run();
          } else {
            this.db
              .insert(campaigns)
              .values({
                tenantId: account.tenantId,
                adAccountId: account.id,
                externalCampaignId: rc.externalId,
                name: rc.name,
                objective: rc.objective,
                status: rc.status,
                dailyBudget: rc.dailyBudget,
                startDate: rc.startDate,
                endDate: rc.endDate,
                createdAt: now,
                updatedAt: now,
              })
              .run();
          }
          campaignsCount += 1;
        }
      })();

      const remoteMetrics = await provider.fetchMetrics(liveAccount, from, to);
      const localCampaigns = this.db.select().from(campaigns).where(eq(campaigns.adAccountId, account.id)).all();
      const idByExternal = new Map(localCampaigns.map((c) => [c.externalCampaignId, c.id]));
      let metricsCount = 0;
      this.dbService.raw.transaction(() => {
        for (const m of remoteMetrics) {
          const campaignId = idByExternal.get(m.campaignExternalId);
          if (!campaignId || !isValidDate(m.date)) continue;
          const row = {
            tenantId: account.tenantId,
            adAccountId: account.id,
            campaignId,
            platform: account.platform,
            date: m.date,
            impressions: m.impressions,
            clicks: m.clicks,
            spend: m.spend,
            conversions: m.conversions,
            conversionValue: m.conversionValue,
            createdAt: now,
          };
          this.db
            .insert(metricsDaily)
            .values(row)
            .onConflictDoUpdate({
              target: [metricsDaily.campaignId, metricsDaily.date],
              set: { impressions: m.impressions, clicks: m.clicks, spend: m.spend, conversions: m.conversions, conversionValue: m.conversionValue },
            })
            .run();
          metricsCount += 1;
        }
      })();

      const message = `Mode live: ${campaignsCount} kampanye dan ${metricsCount} baris metrik disinkronkan dari API ${account.platform}.`;
      this.db.insert(syncLogs).values({
        tenantId: account.tenantId,
        adAccountId: account.id,
        status: "success",
        source: "live",
        message,
        campaignsCount,
        metricsCount,
        createdAt: now,
      }).run();
      this.db.update(adAccounts).set({ lastSyncedAt: now, status: "active", source: "live", updatedAt: now }).where(eq(adAccounts.id, account.id)).run();
      return { accountId: account.id, platform: account.platform, name: account.name, source: "live", campaignsCount, metricsCount, message, syncedAt: now };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Sinkronisasi gagal.";
      this.db.insert(syncLogs).values({
        tenantId: account.tenantId,
        adAccountId: account.id,
        status: "failed",
        source: "live",
        message,
        campaignsCount: 0,
        metricsCount: 0,
        createdAt: now,
      }).run();
      this.db.update(adAccounts).set({ status: "error", updatedAt: now }).where(eq(adAccounts.id, account.id)).run();
      throw new BadRequestException({ pesan: `Sinkronisasi ${account.name} gagal: ${message}` });
    }
  }

  /** Menjalankan aksi ke platform saat mode live. Di mode demo tidak ada panggilan eksternal. */
  async applyAction(account: AdAccount, campaign: Campaign, action: CampaignAction): Promise<void> {
    if (this.mode !== "live") return;
    const provider = LIVE_PROVIDERS[account.platform];
    if (!provider) throw new Error(`Platform ${account.platform} belum didukung.`);
    const liveAccount = this.toLiveAccount(account);
    await provider.applyAction(liveAccount, campaign.externalCampaignId, action);
  }
}

@Global()
@Module({ providers: [AdsService], exports: [AdsService] })
export class AdsModule {}
