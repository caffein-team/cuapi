import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { GeminiService, geminiError } from "./gemini.service";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { AdsService } from "../ads/ads.service";
import { PERMISSIONS } from "../common/permissions";
import { addDays, formatTanggal, nowIso, resolvePeriod, todayJakarta } from "../common/dates";
import { AnalyticsSummaryLike } from "./agent.types";
import { AGENT_TOOL_CATALOG, AgentToolsService, OPENAI_TOOLS, type AgentContext, type ToolResult } from "./agent.tools";
import { DbService } from "../db/db.service";
import { adAccounts, agentMessages, agentProposals, agentThreads, auditLogs, campaigns } from "../db/schema";

export type TraceStep = {
  type: "plan" | "tool" | "proposal" | "llm" | "result";
  title: string;
  detail?: string;
  tool?: string;
  args?: unknown;
  result?: string;
  status?: "ok" | "error" | "pending";
};

type ParsedIntent = {
  from: string;
  to: string;
  platform?: "meta" | "google" | "tiktok";
  wantsReport: boolean;
  explicitAction?: "pause" | "activate" | "update_budget";
  wantsList: boolean;
  wantsAnalysis: boolean;
  campaignHint?: string;
  budgetHint?: number;
};

const SYSTEM_PROMPT = `Kamu adalah "Agen Cuapi", analis iklan digital untuk platform SaaS Cuapi (dashboard iklan Meta, Google, TikTok).
Aturan wajib:
1. Selalu gunakan alat (function tools) untuk membaca data sebelum menyimpulkan angka. Jangan mengarang angka.
2. Kamu HANYA boleh membuat USULAN aksi lewat propose_campaign_action. Kamu tidak dapat menjalankan perubahan apa pun secara langsung; manusia harus menyetujui usulan di panel Persetujuan (human-in-the-loop).
3. Jangan pernah mengatakan perubahan sudah dilakukan. Katakan "usulan dibuat dan menunggu persetujuan".
4. Jawab dalam Bahasa Indonesia yang ringkas, profesional, berbasis angka, gunakan format Markdown (tebal, daftar).
5. Sebutkan periode analisis, angka kunci (belanja, nilai konversi, ROAS), temuan utama, dan usulan/next step.
6. Laporan (generate_report) aman dibuat otomatis karena hanya menyimpan dokumen.`;

const pctText = (v: number | null) => (v === null ? "tidak ada pembanding" : `${v >= 0 ? "+" : ""}${v.toLocaleString("id-ID")}%`);
const num = (n: number) => Math.round(n).toLocaleString("id-ID");
const rp = (n: number) => `Rp${num(n)}`;

@Injectable()
export class AgentService {
  constructor(
    private readonly gemini: GeminiService,
    private readonly dbService: DbService,
    private readonly tools: AgentToolsService,
    private readonly ads: AdsService,
  ) {}

  private get db() {
    return this.dbService.db;
  }

  toolsCatalog(user: { id: number; tenantId: number }) {
    const { model } = this.gemini.settings(user);
    return {
      tools: AGENT_TOOL_CATALOG,
      mode: model ? "llm" : "local",
      provider: model ? "gemini" : "local-planner",
      model,
    };
  }

  /* ----------------------------- Threads ----------------------------- */

  async listThreads(tenantId: number) {
    const threads = await this.db.select().from(agentThreads).where(eq(agentThreads.tenantId, tenantId)).orderBy(desc(agentThreads.updatedAt)).all();
    const messages = await this.db.select().from(agentMessages).where(eq(agentMessages.tenantId, tenantId)).orderBy(asc(agentMessages.id)).all();
    return {
      threads: threads.map((t) => {
        const own = messages.filter((m) => m.threadId === t.id);
        const last = own[own.length - 1];
        return {
          id: t.id,
          title: t.title,
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
          messageCount: own.length,
          preview: last ? last.content.replace(/[*#`_>]/g, "").replace(/\s+/g, " ").slice(0, 140) : "",
          lastRole: last?.role ?? null,
        };
      }),
    };
  }

  async createThread(tenantId: number, userId: number, title?: string) {
    const now = nowIso();
    const [created] = await this.db
      .insert(agentThreads)
      .values({ tenantId, userId, title: title?.trim() || "Percakapan baru", createdAt: now, updatedAt: now })
      .returning()
      .all();
    return { id: created.id, title: created.title, createdAt: created.createdAt, updatedAt: created.updatedAt };
  }

  async getThread(tenantId: number, id: number) {
    const [thread] = await this.db.select().from(agentThreads).where(and(eq(agentThreads.id, id), eq(agentThreads.tenantId, tenantId))).limit(1);
    if (!thread) throw new NotFoundException({ pesan: "Percakapan tidak ditemukan." });
    const messages = await this.db.select().from(agentMessages).where(eq(agentMessages.threadId, id)).orderBy(asc(agentMessages.id)).all();
    const proposals = await this.db.select().from(agentProposals).where(and(eq(agentProposals.tenantId, tenantId), eq(agentProposals.threadId, id))).orderBy(desc(agentProposals.id)).all();
    return {
      thread: { id: thread.id, title: thread.title, createdAt: thread.createdAt, updatedAt: thread.updatedAt },
      messages: messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        trace: parseTrace(m.trace),
        createdAt: m.createdAt,
      })),
      proposals: proposals.map((p) => this.publicProposal(p)),
    };
  }

  async deleteThread(tenantId: number, id: number) {
    const [thread] = await this.db.select().from(agentThreads).where(and(eq(agentThreads.id, id), eq(agentThreads.tenantId, tenantId))).limit(1);
    if (!thread) throw new NotFoundException({ pesan: "Percakapan tidak ditemukan." });
    await this.db.delete(agentThreads).where(eq(agentThreads.id, id));
    return { message: "Percakapan dihapus.", ...(await this.listThreads(tenantId)) };
  }

  /* ------------------------------ Chat ------------------------------- */

  async chat(ctx: AgentContext, input: { threadId?: number; message: string }) {
    const text = input.message.trim();
    if (!text) throw new BadRequestException({ pesan: "Pesan tidak boleh kosong." });
    const config = this.gemini.config({ tenantId: ctx.tenantId, id: ctx.userId });
    let threadId = input.threadId;
    if (threadId) {
      const [thread] = await this.db.select().from(agentThreads).where(and(eq(agentThreads.id, threadId), eq(agentThreads.tenantId, ctx.tenantId))).limit(1);
      if (!thread) throw new NotFoundException({ pesan: "Percakapan tidak ditemukan." });
    } else {
      const created = await this.createThread(ctx.tenantId, ctx.userId, text.length > 60 ? `${text.slice(0, 57)}…` : text);
      threadId = created.id;
    }

    const now = nowIso();
    this.db.insert(auditLogs).values({ tenantId: ctx.tenantId, userId: ctx.userId, action: "agent.message_sent", detail: `Pesan agen: ${text.slice(0, 120)}`, createdAt: now }).run();
    const [userMessage] = await this.db
      .insert(agentMessages)
      .values({ threadId, tenantId: ctx.tenantId, role: "user", content: text, createdAt: now })
      .returning()
      .all();

    const history = await this.db.select().from(agentMessages).where(eq(agentMessages.threadId, threadId)).orderBy(asc(agentMessages.id)).all();
    const prior = history.filter((m) => m.id !== userMessage.id).slice(-12);
    ctx = { ...ctx, threadId };

    let answer: { content: string; trace: TraceStep[] };
    if (config) {
      const trace: TraceStep[] = [];
      try {
        answer = await this.runLlm(config, text, prior.map((m) => ({ role: m.role, content: m.content })), ctx, trace);
      } catch (error) {
        // Jangan menjalankan alat lagi setelah Gemini mungkin sudah membuat laporan atau usulan.
        const reason = geminiError(error instanceof Response ? error.status : 503);
        trace.push({ type: "result", title: "Permintaan Gemini gagal", detail: reason, status: "error" });
        answer = { content: reason, trace };
      }
    } else {
      answer = await this.runLocal(text, ctx);
    }

    const repliedAt = nowIso();
    const [assistantMessage] = await this.db
      .insert(agentMessages)
      .values({ threadId, tenantId: ctx.tenantId, role: "assistant", content: answer.content, trace: JSON.stringify(answer.trace), createdAt: repliedAt })
      .returning()
      .all();
    const autoTitle = text.length > 60 ? `${text.slice(0, 57)}…` : text;
    const [thread] = await this.db.select().from(agentThreads).where(eq(agentThreads.id, threadId)).limit(1);
    await this.db
      .update(agentThreads)
      .set({ updatedAt: repliedAt, title: thread && thread.title === "Percakapan baru" ? autoTitle : thread?.title })
      .where(eq(agentThreads.id, threadId));

    const proposals = await this.db.select().from(agentProposals).where(and(eq(agentProposals.tenantId, ctx.tenantId), eq(agentProposals.threadId, threadId))).orderBy(desc(agentProposals.id)).all();

    return {
      threadId,
      message: { id: assistantMessage.id, role: "assistant", content: assistantMessage.content, trace: parseTrace(assistantMessage.trace), createdAt: assistantMessage.createdAt },
      proposals: proposals.map((p) => this.publicProposal(p)),
      engine: config ? config.provider : "local-planner",
    };
  }

  /* ---------------------------- LLM runtime --------------------------- */

  private async runLlm(
    config: { provider: string; baseUrl: string; apiKey: string; model: string },
    userText: string,
    history: { role: string; content: string }[],
    ctx: AgentContext,
    trace: TraceStep[],
  ): Promise<{ content: string; trace: TraceStep[] }> {
    trace.push(
      { type: "plan", title: "Rencana agen (LLM)", detail: `Model ${config.model} via ${config.provider}. Agen memilih alat secara otonom lalu menyusun jawaban.` },
    );
    const messages: Record<string, unknown>[] = [
      {
        role: "system",
        content: `${SYSTEM_PROMPT}\n\nKonteks: hari ini ${todayJakarta()} (Asia/Jakarta). Pengguna: ${ctx.userName}. Perusahaan (tenant) id: ${ctx.tenantId}.`,
      },
      ...history,
      { role: "user", content: userText },
    ];
    const proposalIds: number[] = [];

    for (let step = 0; step < 6; step++) {
      const res = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
        redirect: "error",
        body: JSON.stringify({ model: config.model, messages, tools: OPENAI_TOOLS, tool_choice: "auto" }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw res;
      const json = await res.json() as {
        choices?: { message?: { role?: string; content?: string | null; tool_calls?: { id: string; type: string; function: { name: string; arguments: string } }[] } }[];
      };
      const message = json.choices?.[0]?.message;
      if (!message) throw new Error("Respons LLM kosong.");
      const toolCalls = message.tool_calls || [];
      if (!toolCalls.length) {
        const content = (message.content || "").trim() || "Selesai menganalisis.";
        trace.push({ type: "result", title: "Jawaban disusun", detail: `${content.length} karakter`, status: "ok" });
        return { content, trace };
      }
      messages.push({ role: "assistant", content: message.content ?? "", tool_calls: toolCalls });
      for (const call of toolCalls) {
        let args: unknown = {};
        try {
          args = call.function.arguments ? JSON.parse(call.function.arguments) : {};
        } catch {
          args = {};
        }
        const result = await this.tools.execute(call.function.name, args, ctx);
        if (result.proposalIds?.length) proposalIds.push(...result.proposalIds);
        trace.push({
          type: "tool",
          title: call.function.name,
          tool: call.function.name,
          detail: describeTool(call.function.name),
          args,
          result: result.summary,
          status: result.ok ? "ok" : "error",
        });
        messages.push({ role: "tool", name: call.function.name, tool_call_id: call.id, content: JSON.stringify({ ok: result.ok, summary: result.summary, data: result.data }) });
      }
      if (step === 5) {
        trace.push({ type: "result", title: "Batas langkah tercapai", detail: "Agen menghentikan pemanggilan alat setelah 6 putaran.", status: "error" });
      }
    }

    const finalMessages = messages.concat({
      role: "user",
      content: "Berikan jawaban akhir ringkas dalam Bahasa Indonesia berdasarkan hasil alat di atas. Jangan memanggil alat lagi.",
    });
    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      redirect: "error",
      body: JSON.stringify({ model: config.model, messages: finalMessages }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw res;
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content?.trim() || "Analisis selesai. Lihat langkah alat di atas untuk detailnya.";
    trace.push({ type: "result", title: "Jawaban disusun", detail: `${content.length} karakter`, status: "ok" });
    if (proposalIds.length) trace.push({ type: "proposal", title: `${proposalIds.length} usulan menunggu persetujuan`, detail: "Buka panel Persetujuan untuk menyetujui atau menolak.", status: "pending" });
    return { content, trace };
  }

  /* --------------------------- Local planner -------------------------- */

  private parseIntent(text: string): ParsedIntent {
    const lower = text.toLowerCase();
    const today = todayJakarta();
    let from = addDays(today, -29);
    let to = today;

    const range = lower.match(/(\d{4}-\d{2}-\d{2})\D+(\d{4}-\d{2}-\d{2})/);
    const days = lower.match(/(\d{1,3})\s*(hari|day)/);
    if (range) {
      const p = resolvePeriod(range[1], range[2]);
      from = p.from;
      to = p.to;
    } else if (days) {
      const n = Math.max(1, Math.min(180, Number(days[1])));
      from = addDays(today, -(n - 1));
    } else if (/minggu ini|7 hari|seminggu/.test(lower)) {
      from = addDays(today, -6);
    } else if (/90 hari|3 bulan|tiga bulan|kuartal/.test(lower)) {
      from = addDays(today, -89);
    } else if (/bulan ini/.test(lower)) {
      from = `${today.slice(0, 8)}01`;
    }

    let platform: ParsedIntent["platform"];
    if (/\b(meta|facebook|fb)\b/.test(lower)) platform = "meta";
    else if (/\bgoogle\b/.test(lower)) platform = "google";
    else if (/\btiktok\b/.test(lower)) platform = "tiktok";

    const wantsReport = /\b(laporan|report|rangkum.*tertulis|dokumen)\b/.test(lower);
    const wantsList = /\b(daftar|list|tampilkan|lihat semua|semua kampanye)\b/.test(lower);
    const wantsAnalysis = /\b(analisis|analisa|analisis|performa|perform|kinerja|diagnosis|diagnosa|evaluasi|review|bagaimana|gimana|kenapa|mengapa|ringkasan|overview|roas)\b/.test(lower);

    let explicitAction: ParsedIntent["explicitAction"];
    if (/\b(jeda|jeda|pause|matikan|hentikan|stop)\b/.test(lower)) explicitAction = "pause";
    else if (/\b(aktifkan|aktifkan kembali|aktifin|nyalakan|resume|enable| unpause)\b/.test(lower)) explicitAction = "activate";
    else if (/\b(naikkan|naikin|tambah|tambahkan|tingkatkan|turunkan|turunin|kurangi|ubah|ganti|atur ulang)\b.*\b(anggaran|budget|biaya harian)\b|\b(anggaran|budget)\b.*\b(naikkan|naikin|tambah|turunkan|kurangi|jadi|menjadi)\b/.test(lower)) {
      explicitAction = "update_budget";
    }

    const budgetMatch = lower.match(/(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(?:juta|jt|ribu|rb|k)?\b/);
    let budgetHint: number | undefined;
    const budgetCtx = lower.match(/(?:menjadi|jadi|ke|hingga|sampai)\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(juta|jt|ribu|rb|k)?/);
    if (budgetCtx) {
      let value = Number(budgetCtx[1].replace(/\./g, "").replace(",", "."));
      const unit = budgetCtx[2];
      if (unit === "juta" || unit === "jt") value *= 1_000_000;
      else if (unit === "ribu" || unit === "rb" || unit === "k") value *= 1_000;
      else if (value < 1000) value *= 1_000_000;
      if (Number.isFinite(value) && value >= 10_000) budgetHint = Math.round(value);
    } else if (budgetMatch) {
      const raw = budgetMatch[1];
      const unit = budgetMatch[3];
      let value = Number(raw.replace(/\./g, "").replace(",", "."));
      if (unit === "juta" || unit === "jt") value *= 1_000_000;
      else if (unit === "ribu" || unit === "rb" || unit === "k") value *= 1_000;
      if (Number.isFinite(value) && value >= 10_000 && value <= 100_000_000) budgetHint = Math.round(value);
    }
    // Hindari salah baca angka periode (mis. "30 hari") sebagai anggaran.
    if (budgetHint && budgetHint >= 10_000 && budgetHint <= 1_000 && days) budgetHint = undefined;

    return { from, to, platform, wantsReport, explicitAction, wantsList, wantsAnalysis, campaignHint: text, budgetHint };
  }

  private matchCampaigns<T extends { id: number; name: string }>(campaigns: T[], hint: string): T[] {
    const lower = hint.toLowerCase();
    const scored = campaigns
      .map((c) => {
        const tokens = c.name.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 4);
        const score = tokens.reduce((s, t) => s + (lower.includes(t) ? 1 : 0), 0);
        const idMatch = new RegExp(`#?\\b${c.id}\\b`).test(lower);
        return { c, score: score + (idMatch ? 3 : 0) };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    return scored.map((x) => x.c);
  }

  private async runLocal(text: string, ctx: AgentContext): Promise<{ content: string; trace: TraceStep[] }> {
    const intent = this.parseIntent(text);
    const trace: TraceStep[] = [];
    const planSteps: string[] = [];
    if (intent.wantsReport) planSteps.push("membaca ringkasan periode lalu menyusun laporan terstruktur");
    else planSteps.push("membaca ringkasan dashboard dan diagnosis kampanye");
    if (intent.explicitAction) planSteps.push(`mencari kampanye yang dimaksud lalu membuat usulan aksi "${intent.explicitAction}" untuk disetujui manusia`);
    else planSteps.push("menyiapkan usulan aksi untuk temuan prioritas (jika ada) tanpa menjalankannya");
    trace.push({
      type: "plan",
      title: "Rencana agen",
      detail: `Perencana lokal (tanpa LLM): ${planSteps.join("; ")}. Periode ${formatTanggal(intent.from)} – ${formatTanggal(intent.to)}${intent.platform ? `, platform ${intent.platform}` : ""}.`,
    });

    const argsOverview = { from: intent.from, to: intent.to, platform: intent.platform };
    const overview = await this.tools.execute("get_dashboard_overview", argsOverview, ctx);
    trace.push({ type: "tool", title: "get_dashboard_overview", tool: "get_dashboard_overview", detail: describeTool("get_dashboard_overview"), args: argsOverview, result: overview.summary, status: overview.ok ? "ok" : "error" });
    const s = overview.data as AnalyticsSummaryLike | null;
    if (!overview.ok || !s) {
      return { content: `Maaf, saya gagal membaca data: ${overview.summary}`, trace };
    }

    const r = s.ringkasan;
    if (!r.spend && !r.revenue && !r.impressions) {
      trace.push({ type: "result", title: "Tidak ada data", detail: "Metrik nol pada periode ini.", status: "error" });
      return {
        content: `Saya tidak menemukan data metrik untuk periode **${s.periode.label}**${intent.platform ? ` di **${intent.platform}**` : ""}.\n\nKemungkinan penyebabnya: belum ada akun iklan yang tersambung atau data belum disinkronkan. Buka halaman **Akun Iklan** lalu klik **Sinkronkan semua**, setelah itu tanyakan lagi.`,
        trace,
      };
    }

    const diagArgs = { from: intent.from, to: intent.to, platform: intent.platform };
    const diag = await this.tools.execute("diagnose_campaigns", diagArgs, ctx);
    trace.push({ type: "tool", title: "diagnose_campaigns", tool: "diagnose_campaigns", detail: describeTool("diagnose_campaigns"), args: diagArgs, result: diag.summary, status: diag.ok ? "ok" : "error" });
    type DiagData = {
      issues: {
        campaignId: number;
        campaignName: string;
        platform: string;
        severity: "tinggi" | "sedang" | "peluang";
        type: string;
        title: string;
        description: string;
        recommendation: string;
        metric: { roas: number; spend: number; ctrPct: number; dailyBudget: number; cpa: number };
        suggestedAction: { type: "pause_campaign" | "activate_campaign" | "update_budget"; newDailyBudget?: number };
      }[];
    };
    const issues = (diag.data as DiagData | null)?.issues ?? [];

    const traceProposal = (result: ToolResult, args: Record<string, unknown>) => {
      trace.push({
        type: "proposal",
        title: "propose_campaign_action",
        tool: "propose_campaign_action",
        detail: describeTool("propose_campaign_action"),
        args,
        result: result.summary,
        status: result.ok ? "pending" : "error",
      });
    };

    const createdProposals: { title: string; id?: number; action: string }[] = [];
    let actionNote = "";

    if (intent.explicitAction) {
      // Cari kampanye yang cocok untuk aksi eksplisit.
      const actionArgs: Record<string, unknown>[] = [];
      if (intent.explicitAction === "pause" || intent.explicitAction === "activate") {
        const nameMatches = this.matchCampaigns(s.kampanyeTeratas, text);
        let targetId: number | undefined = nameMatches[0]?.id;
        if (!targetId) {
          const fromIssues = issues.find((i) => (intent.explicitAction === "pause" ? i.severity === "tinggi" && i.suggestedAction.type === "pause_campaign" : false));
          targetId = fromIssues?.campaignId;
        }
        if (targetId) {
          actionArgs.push({ campaignId: targetId, action: intent.explicitAction, reason: `Diminta langsung oleh pengguna: "${text.slice(0, 180)}"` });
        } else {
          actionNote = intent.explicitAction === "pause"
            ? "Saya tidak menemukan kampanye aktif yang jelas untuk dijeda. Sebutkan nama kampanye (misalnya \"jeda kampanye Advantage+\") atau lihat daftar di halaman Kampanye."
            : "Sebutkan nama kampanye yang ingin diaktifkan kembali, misalnya \"aktifkan kampanye Traffic — Artikel Blog\".";
        }
      } else {
        const nameMatches = this.matchCampaigns(s.kampanyeTeratas, text);
        const target = nameMatches[0];
        if (target) {
          const newBudget = intent.budgetHint ?? Math.round((target.dailyBudget * 1.3) / 10_000) * 10_000;
          actionArgs.push({ campaignId: target.id, action: "update_budget", newDailyBudget: newBudget, reason: `Diminta langsung oleh pengguna: "${text.slice(0, 180)}"` });
        } else if (issues.find((i) => i.campaignId && i.suggestedAction.type === "update_budget")) {
          actionNote = "Sebutkan nama kampanye yang ingin diubah anggarannya, misalnya \"turunkan anggaran Performance Max menjadi Rp1.200.000\".";
        } else {
          actionNote = "Sebutkan nama kampanye dan anggaran barunya, misalnya \"naikkan anggaran Search — Merek Utama menjadi Rp1.000.000\".";
        }
      }
      for (const args of actionArgs) {
        const result = await this.tools.execute("propose_campaign_action", args, ctx);
        traceProposal(result, args);
        if (result.ok) {
          const d = result.data as { proposalId: number; title: string; existing?: boolean; action?: string } | null;
          createdProposals.push({ title: d?.title ?? String(args.action), id: d?.proposalId, action: String(args.action) });
        }
      }
    } else {
      // Mode otonom: siapkan usulan dari diagnosis (maks. 2 masalah + 1 peluang).
      const problems = issues.filter((i) => i.severity !== "peluang").slice(0, 2);
      const opportunity = issues.find((i) => i.severity === "peluang");
      const selected = [...problems, ...(opportunity ? [opportunity] : [])];
      for (const item of selected) {
        const args: Record<string, unknown> =
          item.suggestedAction.type === "pause_campaign"
            ? { campaignId: item.campaignId, action: "pause", reason: item.description }
            : { campaignId: item.campaignId, action: "update_budget", newDailyBudget: item.suggestedAction.newDailyBudget, reason: item.description };
        const result = await this.tools.execute("propose_campaign_action", args, ctx);
        traceProposal(result, args);
        if (result.ok) {
          const d = result.data as { proposalId: number; title: string; existing?: boolean } | null;
          createdProposals.push({ title: d?.title ?? item.title, id: d?.proposalId, action: String(args.action) });
        }
      }
    }

    let reportLine = "";
    if (intent.wantsReport) {
      const reportArgs = { periodStart: intent.from, periodEnd: intent.to, platform: intent.platform, title: `Laporan Performa ${formatTanggal(intent.from)} – ${formatTanggal(intent.to)}${intent.platform ? ` (${intent.platform})` : ""}` };
      const report = await this.tools.execute("generate_report", reportArgs, ctx);
      if (!report.ok) reportLine = report.summary;
      trace.push({ type: "tool", title: "generate_report", tool: "generate_report", detail: describeTool("generate_report"), args: reportArgs, result: report.summary, status: report.ok ? "ok" : "error" });
      const rd = report.data as { reportId?: number; title?: string } | null;
      if (report.ok && rd?.reportId) reportLine = `Laporan **${rd.title}** sudah tersimpan (#${rd.reportId}) dan dapat dibuka di halaman **Laporan**.`;
    }

    if (intent.wantsList) {
      const listArgs = { from: intent.from, to: intent.to, platform: intent.platform };
      const list = await this.tools.execute("list_campaigns", listArgs, ctx);
      trace.push({ type: "tool", title: "list_campaigns", tool: "list_campaigns", detail: describeTool("list_campaigns"), args: listArgs, result: list.summary, status: list.ok ? "ok" : "error" });
    }

    const content = this.composeLocalAnswer(intent, s, issues, createdProposals, actionNote, reportLine);
    trace.push({ type: "result", title: "Jawaban disusun", detail: `Perencana lokal menyusun jawaban (${createdProposals.length} usulan).`, status: "ok" });
    return { content, trace };
  }

  private composeLocalAnswer(
    intent: ParsedIntent,
    s: AnalyticsSummaryLike,
    issues: { campaignId: number; campaignName: string; platform: string; severity: string; title: string; description: string; recommendation: string }[],
    proposals: { title: string; id?: number; action: string }[],
    actionNote: string,
    reportLine: string,
  ): string {
    const r = s.ringkasan;
    const cmp = s.perbandingan;
    const scope = intent.platform ? ` di **${intent.platform === "meta" ? "Meta Ads" : intent.platform === "google" ? "Google Ads" : "TikTok Ads"}**` : " di semua platform";
    const lines: string[] = [];
    lines.push(`### Ringkasan ${s.periode.label}${scope}`);
    lines.push(
      `Selama periode ini, total belanja iklan **${rp(r.spend)}** menghasilkan nilai konversi **${rp(r.revenue)}** dengan **ROAS ${r.roas.toFixed(2)}x**. ` +
        `Tercatat **${num(r.conversions)} konversi** dari **${num(r.clicks)} klik** (CTR ${r.ctrPct.toFixed(2)}%, CPC ${rp(r.cpc)}, biaya per konversi ${rp(r.cpa)}).`,
    );
    lines.push(
      `Dibanding periode sebelumnya: belanja ${pctText(cmp.spend)}, nilai konversi ${pctText(cmp.revenue)}, ROAS ${pctText(cmp.roas)}, konversi ${pctText(cmp.conversions)}.`,
    );
    if (s.platform.length) {
      lines.push("", "**Performa per platform**");
      for (const p of s.platform) {
        lines.push(`- **${p.name}**: belanja ${rp(p.spend)} (${p.shareSpendPct.toLocaleString("id-ID")}% porsi), nilai konversi ${rp(p.revenue)}, ROAS ${p.roas.toFixed(2)}x, ${num(p.conversions)} konversi.`);
      }
    }
    const problems = issues.filter((i) => i.severity !== "peluang");
    const opportunities = issues.filter((i) => i.severity === "peluang");
    if (problems.length) {
      lines.push("", `**Perlu perhatian (${problems.length})**`);
      for (const i of problems.slice(0, 4)) {
        lines.push(`- **${i.campaignName}** (${i.platform === "meta" ? "Meta" : i.platform === "google" ? "Google" : "TikTok"}) — ${i.title}. ${i.recommendation}`);
      }
    }
    if (opportunities.length) {
      lines.push("", `**Peluang (${opportunities.length})**`);
      for (const i of opportunities.slice(0, 3)) {
        lines.push(`- **${i.campaignName}** (${i.platform === "meta" ? "Meta" : i.platform === "google" ? "Google" : "TikTok"}) — ${i.title}. ${i.recommendation}`);
      }
    }
    if (actionNote) lines.push("", actionNote);
    if (proposals.length) {
      lines.push("", "### Usulan aksi — menunggu persetujuan Anda");
      for (const p of proposals) lines.push(`- ${p.title}${p.id ? ` (usulan #${p.id})` : ""}`);
      lines.push("", "Tidak ada perubahan yang dijalankan otomatis. Setujui atau tolak setiap usulan di panel **Persetujuan** pada halaman Agen AI (human-in-the-loop).");
    } else if (!actionNote) {
      lines.push("", "Tidak ada usulan aksi baru yang diperlukan saat ini. Alokasi anggaran dapat dipertahankan sambil memantau ROAS dan CTR.");
    }
    if (reportLine) lines.push("", reportLine);
    return lines.join("\n");
  }

  /* ----------------------------- Proposals ---------------------------- */

  private publicProposal(p: typeof agentProposals.$inferSelect) {
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(p.payload) as Record<string, unknown>;
    } catch {
      payload = {};
    }
    return {
      id: p.id,
      threadId: p.threadId,
      campaignId: p.campaignId,
      actionType: p.actionType,
      title: p.title,
      description: p.description,
      payload,
      rationale: p.rationale,
      risk: p.risk,
      status: p.status,
      createdBy: p.createdBy,
      decidedBy: p.decidedBy,
      decidedAt: p.decidedAt,
      executedAt: p.executedAt,
      result: p.result,
      createdAt: p.createdAt,
    };
  }

  async listProposals(tenantId: number, status?: string) {
    const rows = await this.db.select().from(agentProposals).where(eq(agentProposals.tenantId, tenantId)).orderBy(desc(agentProposals.id)).all();
    const filtered = status && ["pending", "approved", "rejected", "failed"].includes(status) ? rows.filter((r) => r.status === status) : rows;
    const campaignNames = new Map<number, string>();
    const ids = [...new Set(filtered.map((r) => r.campaignId).filter((v): v is number => typeof v === "number"))];
    if (ids.length) {
      const camps = await this.db.select({ id: campaigns.id, name: campaigns.name }).from(campaigns).where(inArray(campaigns.id, ids)).all();
      camps.forEach((c) => campaignNames.set(c.id, c.name));
    }
    return {
      proposals: filtered.map((p) => ({ ...this.publicProposal(p), campaignName: p.campaignId ? (campaignNames.get(p.campaignId) ?? null) : null })),
      counts: {
        pending: rows.filter((r) => r.status === "pending").length,
        approved: rows.filter((r) => r.status === "approved").length,
        rejected: rows.filter((r) => r.status === "rejected").length,
        failed: rows.filter((r) => r.status === "failed").length,
      },
    };
  }

  async approveProposal(ctx: AgentContext, id: number) {
    const [proposal] = await this.db.select().from(agentProposals).where(and(eq(agentProposals.id, id), eq(agentProposals.tenantId, ctx.tenantId))).limit(1);
    if (!proposal) throw new NotFoundException({ pesan: "Usulan tidak ditemukan." });
    if (proposal.status !== "pending") throw new BadRequestException({ pesan: `Usulan sudah diproses (status: ${proposal.status}).` });
    if (!proposal.campaignId) throw new BadRequestException({ pesan: "Usulan tidak memiliki kampanye target." });
    const [campaign] = await this.db.select().from(campaigns).where(and(eq(campaigns.id, proposal.campaignId), eq(campaigns.tenantId, ctx.tenantId))).limit(1);
    if (!campaign) throw new NotFoundException({ pesan: "Kampanye target sudah tidak ada." });
    const [account] = await this.db.select().from(adAccounts).where(eq(adAccounts.id, campaign.adAccountId)).limit(1);
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(proposal.payload) as Record<string, unknown>;
    } catch {
      payload = {};
    }
    const now = nowIso();

    const before = { status: campaign.status, dailyBudget: campaign.dailyBudget };
    const next = { status: campaign.status, dailyBudget: campaign.dailyBudget };
    if (proposal.actionType === "pause_campaign") next.status = "PAUSED";
    else if (proposal.actionType === "activate_campaign") next.status = "ACTIVE";
    else if (proposal.actionType === "update_budget") {
      const budget = Number(payload.newDailyBudget);
      if (!Number.isFinite(budget) || budget < 10_000) throw new BadRequestException({ pesan: "Anggaran pada usulan tidak valid." });
      next.dailyBudget = Math.round(budget);
    } else {
      throw new BadRequestException({ pesan: `Jenis aksi "${proposal.actionType}" tidak dikenal.` });
    }

    try {
      if (account && this.ads.mode === "live" && (account.source === "live" || account.accessTokenEnc)) {
        if (next.status !== before.status) {
          await this.ads.applyAction(account, campaign, { type: next.status === "PAUSED" ? "pause" : "activate" });
        }
        if (next.dailyBudget !== before.dailyBudget) {
          await this.ads.applyAction(account, campaign, { type: "update_budget", newDailyBudget: next.dailyBudget });
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Eksekusi ke platform gagal.";
      this.db.update(agentProposals).set({ result: `Gagal dieksekusi: ${message}` }).where(eq(agentProposals.id, id)).run();
      throw new BadRequestException({ pesan: `Persetujuan dicatat namun eksekusi ke platform gagal: ${message}` });
    }

    const resultText =
      this.ads.mode === "demo"
        ? `Diterapkan di database (mode demo): status ${before.status} → ${next.status}, anggaran ${rp(before.dailyBudget)} → ${rp(next.dailyBudget)} per hari.`
        : `Diterapkan ke platform (mode live): status ${before.status} → ${next.status}, anggaran ${rp(before.dailyBudget)} → ${rp(next.dailyBudget)} per hari.`;

    this.dbService.raw.transaction(() => {
      this.db.update(campaigns).set({ status: next.status, dailyBudget: next.dailyBudget, updatedAt: now }).where(eq(campaigns.id, campaign.id)).run();
      this.db
        .update(agentProposals)
        .set({ status: "approved", decidedBy: ctx.userId, decidedAt: now, executedAt: now, result: resultText })
        .where(eq(agentProposals.id, id))
        .run();
      this.db.insert(auditLogs).values({
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        action: "agent.proposal_approved",
        detail: `Usulan #${id} disetujui & dieksekusi: ${proposal.title}. ${resultText}`,
        createdAt: now,
      }).run();
    })();

    const [updated] = await this.db.select().from(agentProposals).where(eq(agentProposals.id, id)).limit(1);
    return { message: "Usulan disetujui dan dijalankan.", proposal: this.publicProposal(updated), campaign: { id: campaign.id, ...next, before } };
  }

  async rejectProposal(ctx: AgentContext, id: number, reason?: string) {
    const [proposal] = await this.db.select().from(agentProposals).where(and(eq(agentProposals.id, id), eq(agentProposals.tenantId, ctx.tenantId))).limit(1);
    if (!proposal) throw new NotFoundException({ pesan: "Usulan tidak ditemukan." });
    if (proposal.status !== "pending") throw new BadRequestException({ pesan: `Usulan sudah diproses (status: ${proposal.status}).` });
    const now = nowIso();
    const note = reason?.trim() ? `Ditolak: ${reason.trim()}` : "Ditolak oleh pengguna.";
    this.dbService.raw.transaction(() => {
      this.db.update(agentProposals).set({ status: "rejected", decidedBy: ctx.userId, decidedAt: now, result: note }).where(eq(agentProposals.id, id)).run();
      this.db.insert(auditLogs).values({ tenantId: ctx.tenantId, userId: ctx.userId, action: "agent.proposal_rejected", detail: `Usulan #${id} ditolak: ${proposal.title}`, createdAt: now }).run();
    })();
    const [updated] = await this.db.select().from(agentProposals).where(eq(agentProposals.id, id)).limit(1);
    return { message: "Usulan ditolak. Tidak ada perubahan yang dijalankan.", proposal: this.publicProposal(updated) };
  }

  auditTrail(tenantId: number) {
    return this.dbService.raw
      .prepare(
        `SELECT l.id, l.action, l.detail, l.created_at AS createdAt, u.name AS userName
         FROM audit_logs l LEFT JOIN users u ON u.id = l.user_id
         WHERE l.tenant_id = ? ORDER BY l.id DESC LIMIT 30`,
      )
      .all(tenantId);
  }

  permissionCatalog() {
    return PERMISSIONS;
  }
}

function parseTrace(value: string | null): TraceStep[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as TraceStep[]) : [];
  } catch {
    return [];
  }
}

function describeTool(name: string): string {
  return AGENT_TOOL_CATALOG.find((t) => t.name === name)?.description ?? "Alat agen";
}
