import { Injectable } from "@nestjs/common";
import { AdsService } from "../ads/ads.service";
import { addDays, formatTanggal, listDates, pct, resolvePeriod, safeDiv, type Period } from "../common/dates";
import { DbService } from "../db/db.service";

export type PlatformKey = "meta" | "google" | "tiktok";
export const PLATFORM_NAMES: Record<string, string> = { meta: "Meta Ads", google: "Google Ads", tiktok: "TikTok Ads" };

type RawTotals = { spend: number; revenue: number; impressions: number; clicks: number; conversions: number };

type DailyRow = RawTotals & { date: string; platform?: string };
type PlatformRow = RawTotals & { platform: string };
type AccountAggregate = RawTotals & { accountId: number; accountName: string; platform: string };

export type CampaignPerf = {
  id: number;
  name: string;
  status: string;
  objective: string;
  dailyBudget: number;
  startDate: string | null;
  accountId: number;
  accountName: string;
  platform: string;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
  ctr: number;
  cpc: number;
  cvr: number;
  cpa: number;
  ctrPct: number;
  cvrPct: number;
  budgetUtilization: number;
};

export type DiagnosisItem = {
  campaignId: number;
  campaignName: string;
  platform: string;
  accountName: string;
  status: string;
  severity: "tinggi" | "sedang" | "peluang";
  type: string;
  title: string;
  description: string;
  recommendation: string;
  metric: { roas: number; spend: number; ctrPct: number; dailyBudget: number; cpa: number };
  suggestedAction: { type: "pause_campaign" | "activate_campaign" | "update_budget"; newDailyBudget?: number };
};

const zeroTotals = (): RawTotals => ({ spend: 0, revenue: 0, impressions: 0, clicks: 0, conversions: 0 });

export function enrichCampaign(row: Omit<CampaignPerf, "roas" | "ctr" | "cpc" | "cvr" | "cpa" | "ctrPct" | "cvrPct" | "budgetUtilization">, days: number): CampaignPerf {
  const roas = safeDiv(row.revenue, row.spend);
  const ctr = safeDiv(row.clicks, row.impressions);
  const cvr = safeDiv(row.conversions, row.clicks);
  return {
    ...row,
    roas: Math.round(roas * 100) / 100,
    ctr,
    ctrPct: Math.round(ctr * 10000) / 100,
    cpc: Math.round(safeDiv(row.spend, row.clicks)),
    cvr,
    cvrPct: Math.round(cvr * 10000) / 100,
    cpa: Math.round(safeDiv(row.spend, row.conversions)),
    budgetUtilization: row.dailyBudget ? Math.round(safeDiv(row.spend, row.dailyBudget * Math.max(1, days)) * 100) : 0,
  };
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly dbService: DbService,
    private readonly ads: AdsService,
  ) {}

  private totals(tenantId: number, from: string, to: string, platform?: string): RawTotals {
    const sql = `SELECT COALESCE(SUM(spend),0) AS spend, COALESCE(SUM(conversion_value),0) AS revenue,
                        COALESCE(SUM(impressions),0) AS impressions, COALESCE(SUM(clicks),0) AS clicks,
                        COALESCE(SUM(conversions),0) AS conversions
                 FROM metrics_daily WHERE tenant_id = ? AND date BETWEEN ? AND ? ${platform ? "AND platform = ?" : ""}`;
    const stmt = this.dbService.raw.prepare(sql);
    return (platform ? stmt.get(tenantId, from, to, platform) : stmt.get(tenantId, from, to)) as RawTotals;
  }

  private derive(t: RawTotals) {
    return {
      ...t,
      roas: Math.round(safeDiv(t.revenue, t.spend) * 100) / 100,
      ctrPct: Math.round(safeDiv(t.clicks, t.impressions) * 10000) / 100,
      cpc: Math.round(safeDiv(t.spend, t.clicks)),
      cpm: Math.round(safeDiv(t.spend, t.impressions) * 1000),
      cvrPct: Math.round(safeDiv(t.conversions, t.clicks) * 10000) / 100,
      cpa: Math.round(safeDiv(t.spend, t.conversions)),
      valuePerConversion: Math.round(safeDiv(t.revenue, t.conversions)),
    };
  }

  private history(rows: DailyRow[]) {
    const months = new Map<string, RawTotals>();
    const daily = rows.map(({ date, ...totals }) => {
      const month = date.slice(0, 7);
      const sum = months.get(month) ?? zeroTotals();
      sum.spend += totals.spend;
      sum.revenue += totals.revenue;
      sum.clicks += totals.clicks;
      sum.impressions += totals.impressions;
      sum.conversions += totals.conversions;
      months.set(month, sum);
      return { date, ...this.derive(totals) };
    });
    const monthly = Array.from(months, ([date, totals]) => ({ date, ...this.derive(totals) }));
    return { daily: daily.reverse(), monthly: monthly.reverse() };
  }

  campaignPerformance(tenantId: number, from: string, to: string, opts: { platform?: string; accountId?: number; status?: string; search?: string } = {}): CampaignPerf[] {
    // Urutan parameter: subquery (tenantId, from, to), lalu WHERE c.tenant_id = ?, lalu filter JOIN.
    const bound: unknown[] = [tenantId, from, to, tenantId];
    let joinFilter = "";
    if (opts.platform) {
      joinFilter += " AND a.platform = ?";
      bound.push(opts.platform);
    }
    if (opts.accountId) {
      joinFilter += " AND c.ad_account_id = ?";
      bound.push(opts.accountId);
    }
    const sql = `
      SELECT c.id, c.name, c.status, c.objective, c.daily_budget AS dailyBudget, c.start_date AS startDate,
             c.ad_account_id AS accountId, a.name AS accountName, a.platform,
             COALESCE(m.spend,0) AS spend, COALESCE(m.revenue,0) AS revenue, COALESCE(m.impressions,0) AS impressions,
             COALESCE(m.clicks,0) AS clicks, COALESCE(m.conversions,0) AS conversions
      FROM campaigns c
      JOIN ad_accounts a ON a.id = c.ad_account_id
      LEFT JOIN (
        SELECT campaign_id, SUM(spend) AS spend, SUM(conversion_value) AS revenue, SUM(impressions) AS impressions,
               SUM(clicks) AS clicks, SUM(conversions) AS conversions
        FROM metrics_daily WHERE tenant_id = ? AND date BETWEEN ? AND ? GROUP BY campaign_id
      ) m ON m.campaign_id = c.id
      WHERE c.tenant_id = ? ${joinFilter}
      ORDER BY spend DESC, c.id ASC`;
    const rows = this.dbService.raw.prepare(sql).all(...bound) as Omit<CampaignPerf, "roas" | "ctr" | "cpc" | "cvr" | "cpa" | "ctrPct" | "cvrPct" | "budgetUtilization">[];
    let out = rows.map((r) => enrichCampaign(r, 1));
    if (opts.status) out = out.filter((r) => r.status === opts.status);
    if (opts.search) {
      const q = opts.search.toLowerCase();
      out = out.filter((r) => r.name.toLowerCase().includes(q) || r.accountName.toLowerCase().includes(q));
    }
    return out;
  }

  async summary(tenantId: number, query: { from?: string; to?: string; platform?: string }) {
    const period = resolvePeriod(query.from, query.to);
    const platform = (["meta", "google", "tiktok"] as string[]).includes(query.platform || "") ? query.platform : undefined;

    const current = this.derive(this.totals(tenantId, period.from, period.to, platform));
    const previous = this.derive(this.totals(tenantId, period.prevFrom, period.prevTo, platform));

    const dailyParams: unknown[] = [tenantId, period.from, period.to];
    if (platform) dailyParams.push(platform);
    const dailyRows = this.dbService.raw
      .prepare(
        `SELECT date, SUM(spend) AS spend, SUM(conversion_value) AS revenue, SUM(impressions) AS impressions,
                SUM(clicks) AS clicks, SUM(conversions) AS conversions
         FROM metrics_daily WHERE tenant_id = ? AND date BETWEEN ? AND ? ${platform ? "AND platform = ?" : ""}
         GROUP BY date ORDER BY date`,
      )
      .all(...dailyParams) as DailyRow[];
    const dailyMap = new Map(dailyRows.map((r) => [r.date, r]));
    const harian = listDates(period.from, period.to).map((date) => {
      const row = dailyMap.get(date) ?? zeroTotals();
      return {
        date,
        label: formatTanggal(date, false),
        spend: row.spend,
        revenue: row.revenue,
        impressions: row.impressions,
        clicks: row.clicks,
        conversions: row.conversions,
        roas: Math.round(safeDiv(row.revenue, row.spend) * 100) / 100,
      };
    });

    const platformRows = this.dbService.raw
      .prepare(
        `SELECT platform, SUM(spend) AS spend, SUM(conversion_value) AS revenue, SUM(impressions) AS impressions,
                SUM(clicks) AS clicks, SUM(conversions) AS conversions
         FROM metrics_daily WHERE tenant_id = ? AND date BETWEEN ? AND ? ${platform ? "AND platform = ?" : ""}
         GROUP BY platform ORDER BY spend DESC`,
      )
      .all(...dailyParams) as PlatformRow[];
    const platformBreakdown = platformRows.map((p) => ({
      platform: p.platform,
      name: PLATFORM_NAMES[p.platform] ?? p.platform,
      spend: p.spend,
      revenue: p.revenue,
      impressions: p.impressions,
      clicks: p.clicks,
      conversions: p.conversions,
      roas: Math.round(safeDiv(p.revenue, p.spend) * 100) / 100,
      ctrPct: Math.round(safeDiv(p.clicks, p.impressions) * 10000) / 100,
      cpc: Math.round(safeDiv(p.spend, p.clicks)),
      shareSpendPct: Math.round(safeDiv(p.spend, current.spend) * 1000) / 10,
    }));

    const campaigns = this.campaignPerformance(tenantId, period.from, period.to, { platform });
    const kampanyeTeratas = campaigns.filter((c) => c.spend > 0).slice(0, 6);
    const diagnosis = this.diagnoseFrom(campaigns);
    const akunRows = this.dbService.raw
      .prepare(
        `SELECT a.id AS accountId, a.name AS accountName, a.platform,
                COALESCE(SUM(m.spend),0) AS spend, COALESCE(SUM(m.conversion_value),0) AS revenue,
                COALESCE(SUM(m.impressions),0) AS impressions, COALESCE(SUM(m.clicks),0) AS clicks, COALESCE(SUM(m.conversions),0) AS conversions
         FROM ad_accounts a LEFT JOIN metrics_daily m ON m.ad_account_id = a.id AND m.date BETWEEN ? AND ?
         WHERE a.tenant_id = ? GROUP BY a.id ORDER BY spend DESC`,
      )
      .all(period.from, period.to, tenantId) as AccountAggregate[];
    const akun = {
      total: akunRows.length,
      perPlatform: {
        meta: akunRows.filter((a) => a.platform === "meta").length,
        google: akunRows.filter((a) => a.platform === "google").length,
        tiktok: akunRows.filter((a) => a.platform === "tiktok").length,
      },
      performa: akunRows.map((a) => ({
        id: a.accountId,
        name: a.accountName,
        platform: a.platform,
        spend: a.spend,
        revenue: a.revenue,
        roas: Math.round(safeDiv(a.revenue, a.spend) * 100) / 100,
      })),
    };

    const pendingProposals = (
      this.dbService.raw.prepare("SELECT COUNT(*) AS n FROM agent_proposals WHERE tenant_id = ? AND status = 'pending'").get(tenantId) as { n: number }
    ).n;

    const perhatian = diagnosis
      .filter((d) => d.severity !== "peluang")
      .slice(0, 4)
      .map((d) => ({
        id: `diag-${d.campaignId}-${d.type}`,
        campaignId: d.campaignId,
        jenis: d.severity === "tinggi" ? ("rugi" as const) : ("awas" as const),
        judul: `${d.campaignName}: ${d.title}`,
        keterangan: d.description,
        tujuan: `/dashboard/kampanye/${d.campaignId}`,
      }));

    return {
      mode: this.ads.mode,
      periode: { from: period.from, to: period.to, label: period.label, days: period.days, prevFrom: period.prevFrom, prevTo: period.prevTo },
      filter: { platform: platform ?? null },
      ringkasan: current,
      perbandingan: {
        spend: pct(current.spend, previous.spend),
        revenue: pct(current.revenue, previous.revenue),
        roas: pct(current.roas, previous.roas),
        conversions: pct(current.conversions, previous.conversions),
        clicks: pct(current.clicks, previous.clicks),
        ctr: pct(current.ctrPct, previous.ctrPct),
      },
      sebelumnya: { spend: previous.spend, revenue: previous.revenue, roas: previous.roas, conversions: previous.conversions },
      harian,
      history: this.history(dailyRows),
      platform: platformBreakdown,
      kampanyeTeratas,
      perhatian,
      diagnosis: diagnosis.slice(0, 6),
      peluang: diagnosis.filter((d) => d.severity === "peluang").slice(0, 5),
      akun,
      pendingProposals,
      adaData: dailyRows.length > 0,
    };
  }

  diagnose(tenantId: number, query: { from?: string; to?: string; platform?: string } = {}) {
    const period = resolvePeriod(query.from, query.to);
    const platform = (["meta", "google", "tiktok"] as string[]).includes(query.platform || "") ? query.platform : undefined;
    const campaigns = this.campaignPerformance(tenantId, period.from, period.to, { platform });
    return { period, diagnosis: this.diagnoseFrom(campaigns), campaigns, platformBreakdown: this.platformBreakdown(tenantId, period, platform) };
  }

  platformBreakdown(tenantId: number, period: Period, platform?: string) {
    const params: unknown[] = [tenantId, period.from, period.to];
    if (platform) params.push(platform);
    const rows = this.dbService.raw
      .prepare(
        `SELECT platform, SUM(spend) AS spend, SUM(conversion_value) AS revenue, SUM(impressions) AS impressions,
                SUM(clicks) AS clicks, SUM(conversions) AS conversions
         FROM metrics_daily WHERE tenant_id = ? AND date BETWEEN ? AND ? ${platform ? "AND platform = ?" : ""}
         GROUP BY platform ORDER BY spend DESC`,
      )
      .all(...params) as PlatformRow[];
    return rows.map((p) => ({
      ...p,
      name: PLATFORM_NAMES[p.platform] ?? p.platform,
      roas: Math.round(safeDiv(p.revenue, p.spend) * 100) / 100,
      ctrPct: Math.round(safeDiv(p.clicks, p.impressions) * 10000) / 100,
    }));
  }

  diagnoseFrom(campaigns: CampaignPerf[]): DiagnosisItem[] {
    const items: DiagnosisItem[] = [];
    for (const c of campaigns) {
      if (c.status !== "ACTIVE" || c.spend <= 0) continue;
      const metric = { roas: c.roas, spend: c.spend, ctrPct: c.ctrPct, dailyBudget: c.dailyBudget, cpa: c.cpa };
      if (c.roas < 1 && c.spend >= 500_000) {
        items.push({
          campaignId: c.id,
          campaignName: c.name,
          platform: c.platform,
          accountName: c.accountName,
          status: c.status,
          severity: "tinggi",
          type: "pemborosan",
          title: "ROAS di bawah 1x (merugi)",
          description: `Belanja Rp${c.spend.toLocaleString("id-ID")} menghasilkan nilai konversi Rp${c.revenue.toLocaleString("id-ID")} (ROAS ${c.roas.toFixed(2)}x). Setiap Rp1 belanja tidak kembali.`,
          recommendation: "Jeda kampanye, lalu evaluasi audiens, penawaran, dan kreatif sebelum mengaktifkannya kembali.",
          metric,
          suggestedAction: { type: "pause_campaign" },
        });
      } else if (c.roas >= 1 && c.roas < 1.5 && c.spend >= 500_000) {
        items.push({
          campaignId: c.id,
          campaignName: c.name,
          platform: c.platform,
          accountName: c.accountName,
          status: c.status,
          severity: "sedang",
          type: "margin_tipis",
          title: "ROAS rendah, margin iklan tipis",
          description: `ROAS ${c.roas.toFixed(2)}x dengan belanja Rp${c.spend.toLocaleString("id-ID")}. Biaya per akuisisi Rp${c.cpa.toLocaleString("id-ID")}.`,
          recommendation: "Turunkan anggaran harian sekitar 25-30% dan persempit targeting ke segmen dengan konversi terbaik.",
          metric,
          suggestedAction: { type: "update_budget", newDailyBudget: Math.max(50_000, Math.round((c.dailyBudget * 0.7) / 10_000) * 10_000) },
        });
      }
      if (c.ctrPct < 0.8 && c.impressions > 50_000) {
        items.push({
          campaignId: c.id,
          campaignName: c.name,
          platform: c.platform,
          accountName: c.accountName,
          status: c.status,
          severity: "sedang",
          type: "kreatif_lelah",
          title: "CTR rendah, kreatif kemungkinan lelah",
          description: `CTR ${c.ctrPct.toFixed(2)}% dari ${c.impressions.toLocaleString("id-ID")} tayangan.`,
          recommendation: "Uji 2-3 kreatif baru dan perbarui copy sebelum menambah anggaran.",
          metric,
          suggestedAction: { type: "update_budget", newDailyBudget: Math.max(50_000, Math.round((c.dailyBudget * 0.8) / 10_000) * 10_000) },
        });
      }
      if (c.roas >= 4 && c.spend >= 200_000) {
        items.push({
          campaignId: c.id,
          campaignName: c.name,
          platform: c.platform,
          accountName: c.accountName,
          status: c.status,
          severity: "peluang",
          type: "scaling",
          title: "Peluang scaling anggaran",
          description: `ROAS ${c.roas.toFixed(2)}x dengan belanja Rp${c.spend.toLocaleString("id-ID")}. Kinerja jauh di atas rata-rata.`,
          recommendation: "Naikkan anggaran harian 30% secara bertahap dan pantau ROAS selama 3 hari.",
          metric,
          suggestedAction: { type: "update_budget", newDailyBudget: Math.round((c.dailyBudget * 1.3) / 10_000) * 10_000 },
        });
      }
    }
    const order = { tinggi: 0, sedang: 1, peluang: 2 };
    return items.sort((a, b) => order[a.severity] - order[b.severity]);
  }

  campaignDetail(tenantId: number, campaignId: number, query: { from?: string; to?: string }) {
    const period = resolvePeriod(query.from, query.to);
    const [campaign] = this.campaignPerformance(tenantId, period.from, period.to, {}).filter((c) => c.id === campaignId);
    if (!campaign) return null;
    const current = this.derive(this.totalsForCampaign(tenantId, campaignId, period.from, period.to));
    const previous = this.derive(this.totalsForCampaign(tenantId, campaignId, period.prevFrom, period.prevTo));
    const dailyRows = this.dbService.raw
      .prepare(
        `SELECT date, SUM(spend) AS spend, SUM(conversion_value) AS revenue, SUM(impressions) AS impressions,
                SUM(clicks) AS clicks, SUM(conversions) AS conversions
         FROM metrics_daily WHERE tenant_id = ? AND campaign_id = ? AND date BETWEEN ? AND ? GROUP BY date ORDER BY date`,
      )
      .all(tenantId, campaignId, period.from, period.to) as DailyRow[];
    const map = new Map(dailyRows.map((r) => [r.date, r]));
    const harian = listDates(period.from, period.to).map((date) => {
      const row = map.get(date) ?? zeroTotals();
      return {
        date,
        label: formatTanggal(date, false),
        spend: row.spend,
        revenue: row.revenue,
        clicks: row.clicks,
        impressions: row.impressions,
        conversions: row.conversions,
        roas: Math.round(safeDiv(row.revenue, row.spend) * 100) / 100,
      };
    });
    const diagnosis = this.diagnoseFrom([campaign]);
    return {
      mode: this.ads.mode,
      periode: { from: period.from, to: period.to, label: period.label, days: period.days },
      kampanye: { ...campaign, roas: current.roas, ctrPct: current.ctrPct, cpc: current.cpc, cvrPct: current.cvrPct, cpa: current.cpa, spend: current.spend, revenue: current.revenue, conversions: current.conversions, clicks: current.clicks, impressions: current.impressions },
      ringkasan: current,
      sebelumnya: previous,
      perbandingan: {
        spend: pct(current.spend, previous.spend),
        revenue: pct(current.revenue, previous.revenue),
        roas: pct(current.roas, previous.roas),
        conversions: pct(current.conversions, previous.conversions),
      },
      harian,
      history: this.history(dailyRows),
      diagnosis,
      proposals: this.dbService.raw
        .prepare(
          `SELECT id, action_type AS actionType, title, description, status, rationale, risk, created_at AS createdAt, result
           FROM agent_proposals WHERE tenant_id = ? AND campaign_id = ? AND status = 'pending' ORDER BY id DESC`,
        )
        .all(tenantId, campaignId),
    };
  }

  private totalsForCampaign(tenantId: number, campaignId: number, from: string, to: string): RawTotals {
    return this.dbService.raw
      .prepare(
        `SELECT COALESCE(SUM(spend),0) AS spend, COALESCE(SUM(conversion_value),0) AS revenue,
                COALESCE(SUM(impressions),0) AS impressions, COALESCE(SUM(clicks),0) AS clicks,
                COALESCE(SUM(conversions),0) AS conversions
         FROM metrics_daily WHERE tenant_id = ? AND campaign_id = ? AND date BETWEEN ? AND ?`,
      )
      .get(tenantId, campaignId, from, to) as RawTotals;
  }
}
