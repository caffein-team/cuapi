import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { AdsService } from "../ads/ads.service";
import { encryptSecret, maskSecret } from "../common/crypto.util";
import { addDays, nowIso, todayJakarta } from "../common/dates";
import { DbService } from "../db/db.service";
import { adAccounts, auditLogs, campaigns, metricsDaily, syncLogs, type AdAccount } from "../db/schema";
import type { CreateAccountDto, SyncAccountDto, UpdateAccountDto } from "./accounts.dto";

@Injectable()
export class AccountsService {
  constructor(
    private readonly dbService: DbService,
    private readonly ads: AdsService,
  ) {}

  private get db() {
    return this.dbService.db;
  }

  private serialize(account: AdAccount, stats: { campaignCount: number; activeCampaigns: number; spend30: number; revenue30: number }) {
    return {
      id: account.id,
      platform: account.platform,
      name: account.name,
      externalAccountId: account.externalAccountId,
      currency: account.currency,
      timezone: account.timezone,
      status: account.status,
      source: account.source,
      hasAccessToken: Boolean(account.accessTokenEnc),
      hasRefreshToken: Boolean(account.refreshTokenEnc),
      accessTokenMasked: maskSecret(account.accessTokenEnc),
      refreshTokenMasked: maskSecret(account.refreshTokenEnc),
      tokenExpiresAt: account.tokenExpiresAt,
      lastSyncedAt: account.lastSyncedAt,
      createdAt: account.createdAt,
      campaignCount: stats.campaignCount,
      activeCampaigns: stats.activeCampaigns,
      spend30: stats.spend30,
      revenue30: stats.revenue30,
      roas30: stats.spend30 ? Math.round((stats.revenue30 / stats.spend30) * 100) / 100 : 0,
    };
  }

  async list(tenantId: number) {
    const rows = await this.db.select().from(adAccounts).where(eq(adAccounts.tenantId, tenantId)).all();
    const since = addDays(todayJakarta(), -29);
    const campaignStats = this.dbService.raw
      .prepare(
        `SELECT ad_account_id AS accountId, COUNT(*) AS campaignCount,
                SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeCampaigns
         FROM campaigns WHERE tenant_id = ? GROUP BY ad_account_id`,
      )
      .all(tenantId) as { accountId: number; campaignCount: number; activeCampaigns: number }[];
    const metricStats = this.dbService.raw
      .prepare(
        `SELECT ad_account_id AS accountId, COALESCE(SUM(spend),0) AS spend, COALESCE(SUM(conversion_value),0) AS revenue
         FROM metrics_daily WHERE tenant_id = ? AND date >= ? GROUP BY ad_account_id`,
      )
      .all(tenantId, since) as { accountId: number; spend: number; revenue: number }[];
    const logs = this.dbService.raw
      .prepare(
        `SELECT l.id, l.ad_account_id AS accountId, a.name AS accountName, a.platform, l.status, l.source, l.message,
                l.campaigns_count AS campaignsCount, l.metrics_count AS metricsCount, l.created_at AS createdAt
         FROM sync_logs l JOIN ad_accounts a ON a.id = l.ad_account_id
         WHERE l.tenant_id = ? ORDER BY l.id DESC LIMIT 12`,
      )
      .all(tenantId);
    return {
      mode: this.ads.mode,
      accounts: rows.map((a) => {
        const cs = campaignStats.find((s) => s.accountId === a.id);
        const ms = metricStats.find((s) => s.accountId === a.id);
        return this.serialize(a, {
          campaignCount: cs?.campaignCount ?? 0,
          activeCampaigns: cs?.activeCampaigns ?? 0,
          spend30: ms?.spend ?? 0,
          revenue30: ms?.revenue ?? 0,
        });
      }),
      syncLogs: logs,
    };
  }

  private async findAccount(tenantId: number, id: number) {
    const [account] = await this.db.select().from(adAccounts).where(and(eq(adAccounts.id, id), eq(adAccounts.tenantId, tenantId))).limit(1);
    if (!account) throw new NotFoundException({ pesan: "Akun iklan tidak ditemukan." });
    return account;
  }

  async create(tenantId: number, userId: number, dto: CreateAccountDto) {
    const now = nowIso();
    const duplicate = await this.db
      .select()
      .from(adAccounts)
      .where(and(eq(adAccounts.tenantId, tenantId), eq(adAccounts.platform, dto.platform), eq(adAccounts.externalAccountId, dto.externalAccountId.trim())))
      .limit(1);
    if (duplicate.length) throw new BadRequestException({ pesan: "Akun dengan platform dan ID yang sama sudah terdaftar." });
    const [created] = await this.db
      .insert(adAccounts)
      .values({
        tenantId,
        platform: dto.platform,
        name: dto.name.trim(),
        externalAccountId: dto.externalAccountId.trim(),
        accessTokenEnc: dto.accessToken?.trim() ? encryptSecret(dto.accessToken.trim()) : null,
        refreshTokenEnc: dto.refreshToken?.trim() ? encryptSecret(dto.refreshToken.trim()) : null,
        tokenExpiresAt: dto.tokenExpiresAt?.trim() || null,
        currency: dto.currency?.toUpperCase() || "IDR",
        timezone: dto.timezone || "Asia/Jakarta",
        status: "active",
        source: this.ads.mode,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .all();
    this.db.insert(auditLogs).values({ tenantId, userId, action: "account.created", detail: `Akun ${dto.platform} "${created.name}" ditambahkan`, createdAt: now }).run();
    return { createdId: created.id, ...(await this.list(tenantId)) };
  }

  async update(tenantId: number, userId: number, id: number, dto: UpdateAccountDto) {
    const account = await this.findAccount(tenantId, id);
    const now = nowIso();
    const accessTokenEnc = dto.accessToken?.trim() ? encryptSecret(dto.accessToken.trim()) : account.accessTokenEnc;
    const refreshTokenEnc = dto.refreshToken?.trim() ? encryptSecret(dto.refreshToken.trim()) : account.refreshTokenEnc;
    await this.db
      .update(adAccounts)
      .set({
        name: dto.name?.trim() || account.name,
        externalAccountId: dto.externalAccountId?.trim() || account.externalAccountId,
        accessTokenEnc,
        refreshTokenEnc,
        tokenExpiresAt: dto.tokenExpiresAt !== undefined ? dto.tokenExpiresAt.trim() || null : account.tokenExpiresAt,
        currency: dto.currency?.toUpperCase() || account.currency,
        timezone: dto.timezone || account.timezone,
        status: dto.status ?? account.status,
        updatedAt: now,
      })
      .where(eq(adAccounts.id, id));
    this.db.insert(auditLogs).values({ tenantId, userId, action: "account.updated", detail: `Akun ${account.platform} "${account.name}" diperbarui`, createdAt: now }).run();
    return this.list(tenantId);
  }

  async remove(tenantId: number, userId: number, id: number) {
    const account = await this.findAccount(tenantId, id);
    await this.db.delete(adAccounts).where(and(eq(adAccounts.id, id), eq(adAccounts.tenantId, tenantId)));
    this.db.insert(auditLogs).values({ tenantId, userId, action: "account.deleted", detail: `Akun ${account.platform} "${account.name}" dihapus`, createdAt: nowIso() }).run();
    return this.list(tenantId);
  }

  async sync(tenantId: number, id: number, dto: SyncAccountDto = {}) {
    const account = await this.findAccount(tenantId, id);
    const result = await this.ads.syncAccount(account, { from: dto.from, to: dto.to });
    return { result, ...(await this.list(tenantId)) };
  }

  async syncAll(tenantId: number) {
    const rows = await this.db.select().from(adAccounts).where(eq(adAccounts.tenantId, tenantId)).all();
    if (!rows.length) throw new BadRequestException({ pesan: "Belum ada akun iklan untuk disinkronkan." });
    const results: { accountId: number; name: string; ok: boolean; message: string; metricsCount?: number }[] = [];
    for (const account of rows) {
      try {
        const res = await this.ads.syncAccount(account);
        results.push({ accountId: account.id, name: account.name, ok: true, message: res.message, metricsCount: res.metricsCount });
      } catch (error) {
        results.push({ accountId: account.id, name: account.name, ok: false, message: error instanceof Error ? error.message : "Gagal sinkronisasi" });
      }
    }
    return { results, ...(await this.list(tenantId)) };
  }

  async deleteAllForTenant(tenantId: number) {
    await this.db.delete(metricsDaily).where(eq(metricsDaily.tenantId, tenantId));
    await this.db.delete(campaigns).where(eq(campaigns.tenantId, tenantId));
    await this.db.delete(adAccounts).where(eq(adAccounts.tenantId, tenantId));
  }
}
