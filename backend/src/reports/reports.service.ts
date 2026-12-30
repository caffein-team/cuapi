import { Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { AnalyticsService, PLATFORM_NAMES, type DiagnosisItem } from "../analytics/analytics.service";
import { formatTanggal, nowIso, resolvePeriod } from "../common/dates";
import { DbService } from "../db/db.service";
import { auditLogs, reports, users } from "../db/schema";

const rp = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;
const num = (n: number) => Math.round(n).toLocaleString("id-ID");

export type ReportSection =
  | { type: "paragraph"; title?: string; text: string }
  | { type: "kpi"; title: string; items: { label: string; value: string; hint?: string }[] }
  | { type: "table"; title: string; columns: string[]; rows: string[][] }
  | { type: "list"; title: string; items: string[] };

export type ReportContent = { ringkasan: string; sections: ReportSection[] };

@Injectable()
export class ReportsService {
  constructor(
    private readonly dbService: DbService,
    private readonly analytics: AnalyticsService,
  ) {}

  private get db() {
    return this.dbService.db;
  }

  async list(tenantId: number) {
    const rows = await this.db
      .select({
        id: reports.id,
        title: reports.title,
        type: reports.type,
        platform: reports.platform,
        periodStart: reports.periodStart,
        periodEnd: reports.periodEnd,
        summary: reports.summary,
        status: reports.status,
        createdBy: reports.createdBy,
        createdByName: users.name,
        createdAt: reports.createdAt,
      })
      .from(reports)
      .leftJoin(users, eq(users.id, reports.createdBy))
      .where(eq(reports.tenantId, tenantId))
      .orderBy(desc(reports.id))
      .all();
    return { reports: rows };
  }

  async get(tenantId: number, id: number) {
    const [row] = await this.db
      .select({
        id: reports.id,
        title: reports.title,
        type: reports.type,
        platform: reports.platform,
        periodStart: reports.periodStart,
        periodEnd: reports.periodEnd,
        summary: reports.summary,
        content: reports.content,
        status: reports.status,
        createdBy: reports.createdBy,
        createdByName: users.name,
        createdAt: reports.createdAt,
      })
      .from(reports)
      .leftJoin(users, eq(users.id, reports.createdBy))
      .where(and(eq(reports.id, id), eq(reports.tenantId, tenantId)))
      .limit(1)
      .all();
    if (!row) throw new NotFoundException({ pesan: "Laporan tidak ditemukan." });
    return { ...row, content: safeJson(row.content) as ReportContent };
  }

  async create(tenantId: number, userId: number | null, input: { title?: string; periodStart: string; periodEnd: string; platform?: string; type?: string }) {
    const period = resolvePeriod(input.periodStart, input.periodEnd);
    const platform = ["meta", "google", "tiktok"].includes(input.platform || "") ? input.platform : undefined;
    const summary = await this.analytics.summary(tenantId, { from: period.from, to: period.to, platform });
    const content = this.buildContent(summary, period.from, period.to, platform);
    const defaultTitle = `Laporan Performa ${formatTanggal(period.from)} – ${formatTanggal(period.to)}`;
    const title = input.title?.trim() || defaultTitle;
    const now = nowIso();
    const [created] = await this.db
      .insert(reports)
      .values({
        tenantId,
        title,
        type: input.type?.trim() || "performance",
        platform: platform ?? null,
        periodStart: period.from,
        periodEnd: period.to,
        summary: content.ringkasan,
        content: JSON.stringify(content),
        status: "final",
        createdBy: userId,
        createdAt: now,
      })
      .returning()
      .all();
    if (userId) {
      this.db.insert(auditLogs).values({ tenantId, userId, action: "report.created", detail: `Laporan "${title}" dibuat`, createdAt: now }).run();
    }
    return {
      id: created.id,
      title: created.title,
      type: created.type,
      platform: created.platform,
      periodStart: created.periodStart,
      periodEnd: created.periodEnd,
      summary: created.summary,
      status: created.status,
      createdByName: null,
      createdAt: created.createdAt,
    };
  }

  async remove(tenantId: number, userId: number, id: number) {
    const [row] = await this.db.select().from(reports).where(and(eq(reports.id, id), eq(reports.tenantId, tenantId))).limit(1);
    if (!row) throw new NotFoundException({ pesan: "Laporan tidak ditemukan." });
    await this.db.delete(reports).where(eq(reports.id, id));
    this.db.insert(auditLogs).values({ tenantId, userId, action: "report.deleted", detail: `Laporan "${row.title}" dihapus`, createdAt: nowIso() }).run();
    return { message: "Laporan dihapus.", ...(await this.list(tenantId)) };
  }

  async exportMarkdown(tenantId: number, id: number) {
    const report = await this.get(tenantId, id);
    const lines: string[] = [`# ${report.title}`, "", `Periode: ${report.periodStart} s.d. ${report.periodEnd}`, "", report.summary, ""];
    for (const section of report.content.sections) {
      if ("title" in section && section.title) lines.push(`## ${section.title}`, "");
      if (section.type === "paragraph") lines.push(section.text, "");
      if (section.type === "list") lines.push(...section.items.map((i) => `- ${i}`), "");
      if (section.type === "kpi") lines.push(...section.items.map((i) => `- **${i.label}**: ${i.value}${i.hint ? ` (${i.hint})` : ""}`), "");
      if (section.type === "table") {
        lines.push(`| ${section.columns.join(" | ")} |`, `| ${section.columns.map(() => "---").join(" | ")} |`);
        lines.push(...section.rows.map((r) => `| ${r.join(" | ")} |`), "");
      }
    }
    const filename = `${report.title.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "laporan"}.md`;
    return { filename, markdown: lines.join("\n") };
  }

  private buildContent(summary: Awaited<ReturnType<AnalyticsService["summary"]>>, from: string, to: string, platform?: string): ReportContent {
    const r = summary.ringkasan;
    const d = summary.perbandingan;
    const label = `${formatTanggal(from)} – ${formatTanggal(to)}`;
    const scope = platform ? PLATFORM_NAMES[platform] : "semua platform";
    const best = [...summary.platform].filter((p) => p.spend > 0).sort((a, b) => b.roas - a.roas)[0];
    const worst = [...summary.platform].filter((p) => p.spend > 0).sort((a, b) => a.roas - b.roas)[0];

    const naikTurun = (v: number | null, satuan = "%") => (v === null ? "tidak ada pembanding" : `${v >= 0 ? "naik" : "turun"} ${Math.abs(v).toLocaleString("id-ID")}${satuan}`);

    const narasi = [
      `Pada periode ${label} untuk ${scope}, Cuapi mencatat total belanja iklan sebesar ${rp(r.spend)} dengan nilai konversi ${rp(r.revenue)} sehingga menghasilkan ROAS ${r.roas.toFixed(2)}x.`,
      `Dibanding periode sebelumnya, belanja ${naikTurun(d.spend)}, nilai konversi ${naikTurun(d.revenue)}, dan ROAS ${naikTurun(d.roas)}.`,
      best && worst
        ? `Platform dengan ROAS terbaik adalah ${best.name} (${best.roas.toFixed(2)}x), sedangkan ${worst.name} memiliki ROAS terendah (${worst.roas.toFixed(2)}x).`
        : "Belum ada data platform yang cukup pada periode ini.",
      `Total ${num(r.conversions)} konversi berasal dari ${num(r.clicks)} klik (CTR ${r.ctrPct.toFixed(2)}%) dan ${num(r.impressions)} tayangan. Biaya per klik rata-rata ${rp(r.cpc)} dan biaya per konversi ${rp(r.cpa)}.`,
    ].join(" ");

    const rekomendasi = this.recommendations(summary.diagnosis, summary.peluang);
    const bermasalah = summary.diagnosis.filter((x) => x.severity !== "peluang");
    const sections: ReportSection[] = [
      {
        type: "paragraph",
        title: "Ringkasan Eksekutif",
        text: narasi,
      },
      {
        type: "kpi",
        title: "Indikator Utama",
        items: [
          { label: "Belanja Iklan", value: rp(r.spend), hint: `Perubahan ${naikTurun(d.spend)}` },
          { label: "Nilai Konversi", value: rp(r.revenue), hint: `Perubahan ${naikTurun(d.revenue)}` },
          { label: "ROAS", value: `${r.roas.toFixed(2)}x`, hint: `Perubahan ${naikTurun(d.roas)}` },
          { label: "Konversi", value: num(r.conversions), hint: `Perubahan ${naikTurun(d.conversions)}` },
          { label: "Klik", value: num(r.clicks), hint: `CTR ${r.ctrPct.toFixed(2)}%` },
          { label: "Biaya per Konversi", value: rp(r.cpa), hint: `CPC ${rp(r.cpc)}` },
        ],
      },
      {
        type: "table",
        title: "Performa per Platform",
        columns: ["Platform", "Belanja", "Nilai Konversi", "ROAS", "Konversi", "CTR", "Porsi Belanja"],
        rows: summary.platform.map((p) => [p.name, rp(p.spend), rp(p.revenue), `${p.roas.toFixed(2)}x`, num(p.conversions), `${p.ctrPct.toFixed(2)}%`, `${p.shareSpendPct.toLocaleString("id-ID")}%`]),
      },
      {
        type: "table",
        title: "Kampanye dengan Kontribusi Terbesar",
        columns: ["Kampanye", "Platform", "Belanja", "Nilai Konversi", "ROAS", "Konversi"],
        rows: summary.kampanyeTeratas.map((c) => [c.name, PLATFORM_NAMES[c.platform] ?? c.platform, rp(c.spend), rp(c.revenue), `${c.roas.toFixed(2)}x`, num(c.conversions)]),
      },
      bermasalah.length
        ? {
            type: "table",
            title: "Kampanye yang Perlu Perhatian",
            columns: ["Kampanye", "Platform", "Temuan", "ROAS", "Belanja", "Rekomendasi"],
            rows: bermasalah.map((c) => [c.campaignName, PLATFORM_NAMES[c.platform] ?? c.platform, c.title, `${c.metric.roas.toFixed(2)}x`, rp(c.metric.spend), c.recommendation]),
          }
        : { type: "paragraph", title: "Kampanye yang Perlu Perhatian", text: "Tidak ditemukan kampanye dengan indikasi pemborosan atau margin tipis pada periode ini." },
      {
        type: "list",
        title: "Rekomendasi & Tindak Lanjut",
        items: rekomendasi,
      },
      {
        type: "paragraph",
        title: "Catatan Metodologi",
        text: "Seluruh angka dihitung dari tabel metrik harian yang disinkronkan dari akun iklan yang terhubung. Nilai konversi mengikuti atribusi masing-masing platform. Laporan ini dapat dijadikan dasar usulan aksi agen AI, namun setiap perubahan anggaran atau status kampanye tetap memerlukan persetujuan manusia melalui gerbang persetujuan (human-in-the-loop).",
      },
    ];
    return { ringkasan: `${narasi} Laporan ini memuat ${summary.platform.length} platform, ${summary.kampanyeTeratas.length} kampanye teratas, dan ${rekomendasi.length} rekomendasi tindak lanjut.`, sections };
  }

  private recommendations(diagnosis: DiagnosisItem[], peluang: DiagnosisItem[]): string[] {
    const out: string[] = [];
    for (const d of diagnosis) out.push(`${d.campaignName}: ${d.recommendation}`);
    for (const p of peluang) out.push(`${p.campaignName}: ${p.recommendation}`);
    if (!out.length) {
      out.push("Pertahankan alokasi anggaran saat ini dan lanjutkan pemantauan ROAS serta CTR secara berkala.");
      out.push("Uji variasi kreatif baru pada kampanye dengan tayangan tinggi untuk menjaga efisiensi biaya.");
    }
    out.push("Gunakan halaman Agen AI untuk mengubah rekomendasi di atas menjadi usulan aksi yang dapat Anda setujui atau tolak.");
    return out;
  }
}

function safeJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return { ringkasan: "", sections: [] };
  }
}
