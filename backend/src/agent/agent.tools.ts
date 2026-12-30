import { BadRequestException, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { AnalyticsService, PLATFORM_NAMES, type DiagnosisItem } from "../analytics/analytics.service";
import { addDays, isValidDate, nowIso, resolvePeriod, todayJakarta } from "../common/dates";
import { DbService } from "../db/db.service";
import { adAccounts, agentProposals, auditLogs, campaigns } from "../db/schema";
import { ReportsService } from "../reports/reports.service";

export type AgentContext = { tenantId: number; userId: number; userName: string; threadId?: number; permissions?: string[]; isTenantAdmin?: boolean };

const TOOL_PERMISSIONS = new Map([
  ["get_dashboard_overview", "dashboard:view"],
  ["diagnose_campaigns", "campaigns:view"],
  ["list_campaigns", "campaigns:view"],
  ["propose_campaign_action", "campaigns:view"],
  ["list_accounts", "accounts:view"],
  ["generate_report", "reports:manage"],
]);

export type ToolResult = {
  ok: boolean;
  summary: string;
  data: unknown;
  proposalIds?: number[];
};

export type AgentToolInfo = {
  name: string;
  label: string;
  description: string;
  category: "baca" | "tulis_aman" | "usulan";
};

export const AGENT_TOOL_CATALOG: AgentToolInfo[] = [
  { name: "get_dashboard_overview", label: "Ringkasan dashboard", description: "Membaca agregat metrik (belanja, nilai konversi, ROAS, CTR) dari database untuk periode & platform tertentu.", category: "baca" },
  { name: "list_campaigns", label: "Daftar kampanye", description: "Membaca kampanye beserta metrik teragregasi, status, dan anggaran harian.", category: "baca" },
  { name: "diagnose_campaigns", label: "Diagnosis otomatis", description: "Mendeteksi pemborosan anggaran, margin tipis, kreatif lelah, dan peluang scaling.", category: "baca" },
  { name: "list_accounts", label: "Akun iklan", description: "Membaca akun Meta/Google/TikTok yang terhubung beserta status sinkronisasi.", category: "baca" },
  { name: "generate_report", label: "Susun laporan", description: "Menyusun laporan performa terstruktur dan menyimpannya ke halaman Laporan.", category: "tulis_aman" },
  { name: "propose_campaign_action", label: "Usulkan aksi kampanye", description: "Membuat usulan jeda/aktivasi/ubah anggaran. TIDAK mengeksekusi perubahan; menunggu persetujuan manusia.", category: "usulan" },
];

export const OPENAI_TOOLS = [
  {
    type: "function",
    function: {
      name: "get_dashboard_overview",
      description: "Baca ringkasan performa iklan (belanja, nilai konversi, ROAS, CTR, konversi) untuk periode dan platform tertentu dari database.",
      parameters: {
        type: "object",
        properties: {
          from: { type: "string", description: "Tanggal mulai YYYY-MM-DD" },
          to: { type: "string", description: "Tanggal akhir YYYY-MM-DD" },
          platform: { type: "string", enum: ["meta", "google", "tiktok"], description: "Filter platform (opsional)" },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_campaigns",
      description: "Baca daftar kampanye dan metriknya untuk periode tertentu.",
      parameters: {
        type: "object",
        properties: {
          from: { type: "string" },
          to: { type: "string" },
          platform: { type: "string", enum: ["meta", "google", "tiktok"] },
          status: { type: "string", enum: ["ACTIVE", "PAUSED", "ENDED"] },
          search: { type: "string" },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "diagnose_campaigns",
      description: "Diagnosis otomatis kampanye: pemborosan (ROAS<1), margin tipis, CTR rendah, dan peluang scaling.",
      parameters: {
        type: "object",
        properties: {
          from: { type: "string" },
          to: { type: "string" },
          platform: { type: "string", enum: ["meta", "google", "tiktok"] },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_accounts",
      description: "Baca akun iklan yang terhubung (Meta, Google, TikTok) beserta statusnya.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_report",
      description: "Buat laporan performa terstruktur untuk periode tertentu dan simpan ke database. Aman dijalankan tanpa persetujuan.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          periodStart: { type: "string", description: "YYYY-MM-DD" },
          periodEnd: { type: "string", description: "YYYY-MM-DD" },
          platform: { type: "string", enum: ["meta", "google", "tiktok"] },
          type: { type: "string" },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_campaign_action",
      description: "Buat usulan aksi untuk kampanye (pause, activate, update_budget). Usulan menunggu persetujuan manusia dan belum mengubah data apa pun.",
      parameters: {
        type: "object",
        properties: {
          campaignId: { type: "number" },
          action: { type: "string", enum: ["pause", "activate", "update_budget"] },
          newDailyBudget: { type: "number", description: "Wajib untuk action=update_budget, dalam rupiah penuh" },
          reason: { type: "string", description: "Alasan berbasis data" },
        },
        required: ["campaignId", "action", "reason"],
        additionalProperties: false,
      },
    },
  },
];

const num = (n: number) => Math.round(n).toLocaleString("id-ID");
const rp = (n: number) => `Rp${num(n)}`;

@Injectable()
export class AgentToolsService {
  constructor(
    private readonly dbService: DbService,
    private readonly analytics: AnalyticsService,
    private readonly reports: ReportsService,
  ) {}

  private get db() {
    return this.dbService.db;
  }

  async execute(name: string, rawArgs: unknown, ctx: AgentContext): Promise<ToolResult> {
    const permission = TOOL_PERMISSIONS.get(name);
    if (permission && !ctx.isTenantAdmin && !ctx.permissions?.includes(permission)) {
      return { ok: false, summary: `Alat ${name} memerlukan izin ${permission}.`, data: null };
    }
    const args = (rawArgs && typeof rawArgs === "object" ? rawArgs : {}) as Record<string, unknown>;
    try {
      switch (name) {
        case "get_dashboard_overview":
          return await this.getDashboardOverview(args, ctx);
        case "list_campaigns":
          return await this.listCampaigns(args, ctx);
        case "diagnose_campaigns":
          return await this.diagnoseCampaigns(args, ctx);
        case "list_accounts":
          return await this.listAccounts(ctx);
        case "generate_report":
          return await this.generateReport(args, ctx);
        case "propose_campaign_action":
          return await this.proposeCampaignAction(args, ctx);
        default:
          return { ok: false, summary: `Alat "${name}" tidak dikenal.`, data: null };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Terjadi kesalahan saat menjalankan alat.";
      return { ok: false, summary: `Gagal menjalankan ${name}: ${message}`, data: null };
    }
  }

  private platformOf(args: Record<string, unknown>): string | undefined {
    return ["meta", "google", "tiktok"].includes(String(args.platform || "")) ? String(args.platform) : undefined;
  }

  private async getDashboardOverview(args: Record<string, unknown>, ctx: AgentContext): Promise<ToolResult> {
    const platform = this.platformOf(args);
    const from = isValidDate(args.from) ? args.from : undefined;
    const to = isValidDate(args.to) ? args.to : undefined;
    const s = await this.analytics.summary(ctx.tenantId, { from, to, platform });
    const r = s.ringkasan;
    const data = {
      periode: s.periode,
      ringkasan: { spend: r.spend, revenue: r.revenue, roas: r.roas, conversions: r.conversions, clicks: r.clicks, impressions: r.impressions, ctrPct: r.ctrPct, cpc: r.cpc, cpa: r.cpa },
      perbandingan: s.perbandingan,
      platform: s.platform.map((p) => ({ platform: p.platform, name: p.name, spend: p.spend, revenue: p.revenue, roas: p.roas, conversions: p.conversions, shareSpendPct: p.shareSpendPct })),
      kampanyeTeratas: s.kampanyeTeratas.slice(0, 5).map((c) => ({ id: c.id, name: c.name, platform: c.platform, spend: c.spend, revenue: c.revenue, roas: c.roas, status: c.status })),
      jumlahPerhatian: s.perhatian.length,
      jumlahPeluang: s.peluang.length,
      pendingProposals: s.pendingProposals,
    };
    const summary = `Periode ${s.periode.label}: belanja ${rp(r.spend)}, nilai konversi ${rp(r.revenue)}, ROAS ${r.roas.toFixed(2)}x, ${num(r.conversions)} konversi dari ${num(r.clicks)} klik (CTR ${r.ctrPct.toFixed(2)}%). ${s.platform.length} platform aktif, ${s.perhatian.length} kampanye perlu perhatian.`;
    return { ok: true, summary, data };
  }

  private async listCampaigns(args: Record<string, unknown>, ctx: AgentContext): Promise<ToolResult> {
    const period = resolvePeriod(isValidDate(args.from) ? args.from : undefined, isValidDate(args.to) ? args.to : undefined);
    const platform = this.platformOf(args);
    const status = ["ACTIVE", "PAUSED", "ENDED"].includes(String(args.status || "")) ? String(args.status) : undefined;
    const search = typeof args.search === "string" ? args.search : undefined;
    const rows = this.analytics.campaignPerformance(ctx.tenantId, period.from, period.to, { platform, status, search });
    const data = rows.slice(0, 30).map((c) => ({
      id: c.id,
      name: c.name,
      platform: c.platform,
      accountName: c.accountName,
      status: c.status,
      dailyBudget: c.dailyBudget,
      spend: c.spend,
      revenue: c.revenue,
      roas: c.roas,
      ctrPct: c.ctrPct,
      conversions: c.conversions,
      cpa: c.cpa,
    }));
    const summary = `Ditemukan ${rows.length} kampanye untuk periode ${period.label}${platform ? ` di ${PLATFORM_NAMES[platform]}` : ""}${status ? ` dengan status ${status}` : ""}. Total belanja ${rp(rows.reduce((s, r) => s + r.spend, 0))}.`;
    return { ok: true, summary, data: { periode: period, campaigns: data } };
  }

  private async diagnoseCampaigns(args: Record<string, unknown>, ctx: AgentContext): Promise<ToolResult> {
    const platform = this.platformOf(args);
    const from = isValidDate(args.from) ? args.from : undefined;
    const to = isValidDate(args.to) ? args.to : undefined;
    const result = this.analytics.diagnose(ctx.tenantId, { from, to, platform });
    const issues = result.diagnosis.map((d) => ({
      campaignId: d.campaignId,
      campaignName: d.campaignName,
      platform: d.platform,
      severity: d.severity,
      type: d.type,
      title: d.title,
      description: d.description,
      recommendation: d.recommendation,
      suggestedAction: d.suggestedAction,
      metric: d.metric,
    }));
    const high = issues.filter((i) => i.severity === "tinggi").length;
    const medium = issues.filter((i) => i.severity === "sedang").length;
    const opportunities = issues.filter((i) => i.severity === "peluang").length;
    const summary = `Diagnosis ${result.period.label}: ${high} temuan prioritas tinggi (pemborosan), ${medium} prioritas sedang, ${opportunities} peluang scaling.`;
    return { ok: true, summary, data: { periode: result.period, issues } };
  }

  private async listAccounts(ctx: AgentContext): Promise<ToolResult> {
    const rows = this.dbService.raw
      .prepare(
        `SELECT a.id, a.platform, a.name, a.external_account_id AS externalAccountId, a.status, a.source, a.last_synced_at AS lastSyncedAt,
                (SELECT COUNT(*) FROM campaigns c WHERE c.ad_account_id = a.id) AS campaigns,
                (SELECT COUNT(*) FROM campaigns c WHERE c.ad_account_id = a.id AND c.status = 'ACTIVE') AS activeCampaigns,
                (a.access_token_enc IS NOT NULL) AS hasAccessToken, (a.refresh_token_enc IS NOT NULL) AS hasRefreshToken
         FROM ad_accounts a WHERE a.tenant_id = ? ORDER BY a.id`,
      )
      .all(ctx.tenantId) as { id: number; platform: string; name: string; externalAccountId: string; status: string; source: string; lastSyncedAt: string | null; campaigns: number; activeCampaigns: number; hasAccessToken: number; hasRefreshToken: number }[];
    const data = rows.map((r) => ({ ...r, hasAccessToken: Boolean(r.hasAccessToken), hasRefreshToken: Boolean(r.hasRefreshToken) }));
    const byPlatform = ["meta", "google", "tiktok"].map((p) => `${PLATFORM_NAMES[p]}: ${rows.filter((r) => r.platform === p).length} akun`).join(", ");
    return { ok: true, summary: `${rows.length} akun iklan terhubung (${byPlatform}).`, data };
  }

  private async generateReport(args: Record<string, unknown>, ctx: AgentContext): Promise<ToolResult> {
    const today = todayJakarta();
    const periodStart = isValidDate(args.periodStart) ? args.periodStart : isValidDate(args.from) ? String(args.from) : addDays(today, -6);
    const periodEnd = isValidDate(args.periodEnd) ? args.periodEnd : isValidDate(args.to) ? String(args.to) : today;
    const platform = this.platformOf(args);
    const title = typeof args.title === "string" && args.title.trim() ? args.title.trim() : undefined;
    const report = await this.reports.create(ctx.tenantId, ctx.userId, {
      title,
      periodStart,
      periodEnd,
      platform,
      type: typeof args.type === "string" ? args.type : "performance",
    });
    return {
      ok: true,
      summary: `Laporan "${report.title}" (#${report.id}) dibuat untuk periode ${report.periodStart} s.d. ${report.periodEnd}.`,
      data: { reportId: report.id, title: report.title, periodStart: report.periodStart, periodEnd: report.periodEnd, summary: report.summary },
    };
  }

  async proposeCampaignAction(args: Record<string, unknown>, ctx: AgentContext): Promise<ToolResult> {
    const campaignId = Number(args.campaignId);
    const action = String(args.action || "");
    if (!Number.isFinite(campaignId) || !["pause", "activate", "update_budget"].includes(action)) {
      return { ok: false, summary: "Parameter usulan tidak lengkap (campaignId & action).", data: null };
    }
    const [campaign] = await this.db.select().from(campaigns).where(and(eq(campaigns.id, campaignId), eq(campaigns.tenantId, ctx.tenantId))).limit(1);
    if (!campaign) return { ok: false, summary: `Kampanye #${campaignId} tidak ditemukan di perusahaan ini.`, data: null };
    const [campaignAccount] = await this.db.select().from(adAccounts).where(eq(adAccounts.id, campaign.adAccountId)).limit(1);
    const campaignPlatformName = PLATFORM_NAMES[campaignAccount?.platform ?? ""] ?? campaignAccount?.platform ?? "iklan";
    const actionType = action === "pause" ? "pause_campaign" : action === "activate" ? "activate_campaign" : "update_budget";
    if (action === "pause" && campaign.status === "PAUSED") return { ok: false, summary: `Kampanye "${campaign.name}" sudah dalam status PAUSED.`, data: null };
    if (action === "activate" && campaign.status === "ACTIVE") return { ok: false, summary: `Kampanye "${campaign.name}" sudah dalam status ACTIVE.`, data: null };

    const period = resolvePeriod(undefined, undefined);
    const perf = this.analytics.campaignPerformance(ctx.tenantId, period.from, period.to, {}).find((c) => c.id === campaignId);
    const reason = typeof args.reason === "string" && args.reason.trim() ? args.reason.trim() : "Berdasarkan analisis performa kampanye.";
    const payload: Record<string, unknown> = { campaignId, action };
    let title = "";
    let description = "";
    let risk = "";

    if (action === "update_budget") {
      const newDailyBudget = Number(args.newDailyBudget);
      if (!Number.isFinite(newDailyBudget) || newDailyBudget < 10_000) return { ok: false, summary: "Anggaran harian baru minimal Rp10.000.", data: null };
      if (newDailyBudget > 100_000_000) return { ok: false, summary: "Anggaran harian baru melebihi batas wajar Rp100.000.000.", data: null };
      if (newDailyBudget === campaign.dailyBudget) return { ok: false, summary: `Anggaran kampanye sudah Rp${num(campaign.dailyBudget)} per hari.`, data: null };
      payload.newDailyBudget = Math.round(newDailyBudget);
      payload.previousDailyBudget = campaign.dailyBudget;
      const arah = newDailyBudget > campaign.dailyBudget ? "Naikkan" : "Turunkan";
      const delta = Math.round(((newDailyBudget - campaign.dailyBudget) / Math.max(1, campaign.dailyBudget)) * 1000) / 10;
      title = `${arah} anggaran ${campaign.name} menjadi ${rp(newDailyBudget)}/hari`;
      description = `Anggaran saat ini ${rp(campaign.dailyBudget)}/hari. Usulan ${delta >= 0 ? "+" : ""}${delta.toLocaleString("id-ID")}% menjadi ${rp(newDailyBudget)}/hari.${perf ? ` Kinerja 30 hari: ROAS ${perf.roas.toFixed(2)}x, belanja ${rp(perf.spend)}, nilai konversi ${rp(perf.revenue)}.` : ""}`;
      risk = newDailyBudget > campaign.dailyBudget
        ? `Belanja iklan dapat naik hingga ${rp(newDailyBudget - campaign.dailyBudget)} per hari. Pantau ROAS minimal 3 hari setelah perubahan.`
        : `Trafik dan konversi berpotensi turun. Dapat dikembalikan kapan saja melalui halaman Kampanye.`;
    } else {
      title = action === "pause" ? `Jeda kampanye ${campaign.name}` : `Aktifkan kembali kampanye ${campaign.name}`;
      description = `${campaign.name} (${campaignPlatformName}) ${action === "pause" ? "akan dijeda" : "akan diaktifkan kembali"}. Anggaran harian ${rp(campaign.dailyBudget)}.${perf ? ` Kinerja 30 hari: ROAS ${perf.roas.toFixed(2)}x, belanja ${rp(perf.spend)}.` : ""}`;
      risk = action === "pause"
        ? "Trafik dan konversi dari kampanye ini akan berhenti. Kampanye dapat diaktifkan kembali kapan saja."
        : "Belanja iklan akan berjalan kembali sesuai anggaran harian. Pastikan targeting dan kreatif sudah dievaluasi.";
    }

    // Hindari usulan duplikat yang masih menunggu persetujuan.
    const pending = this.db.select().from(agentProposals).where(and(eq(agentProposals.tenantId, ctx.tenantId), eq(agentProposals.status, "pending"))).all();
    const duplicate = pending.find((p) => {
      try {
        const parsed = JSON.parse(p.payload) as Record<string, unknown>;
        if (p.campaignId !== campaignId || p.actionType !== actionType) return false;
        if (actionType === "update_budget") return Number(parsed.newDailyBudget) === Number(payload.newDailyBudget);
        return true;
      } catch {
        return false;
      }
    });
    if (duplicate) {
      return {
        ok: true,
        summary: `Usulan serupa sudah ada dan masih menunggu persetujuan: "${duplicate.title}" (#${duplicate.id}).`,
        data: { proposalId: duplicate.id, existing: true, status: "pending", title: duplicate.title },
        proposalIds: [duplicate.id],
      };
    }

    const now = nowIso();
    const [created] = await this.db
      .insert(agentProposals)
      .values({
        tenantId: ctx.tenantId,
        threadId: ctx.threadId ?? null,
        campaignId,
        actionType,
        title,
        description,
        payload: JSON.stringify(payload),
        rationale: reason,
        risk,
        status: "pending",
        createdBy: ctx.userId,
        createdAt: now,
      })
      .returning()
      .all();
    this.db.insert(auditLogs).values({
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      action: "agent.proposal_created",
      detail: `Usulan #${created.id}: ${title}`,
      createdAt: now,
    }).run();
    return {
      ok: true,
      summary: `Usulan #${created.id} dibuat dan menunggu persetujuan manusia: ${title}.`,
      data: { proposalId: created.id, existing: false, status: "pending", title, action: actionType, campaignId, newDailyBudget: payload.newDailyBudget ?? null },
      proposalIds: [created.id],
    };
  }
}

export type { DiagnosisItem };
