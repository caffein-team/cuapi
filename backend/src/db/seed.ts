import { sql } from "drizzle-orm";
import { encryptSecret, hashPassword } from "../common/crypto.util";
import { addDays, nowIso, todayJakarta } from "../common/dates";
import { ALL_PERMISSIONS } from "../common/permissions";
import { DEMO_CAMPAIGNS } from "../ads/demo-templates";
import type { DbService } from "./db.service";
import {
  adAccounts,
  agentMessages,
  agentProposals,
  agentThreads,
  auditLogs,
  campaigns,
  invoices,
  leads,
  leadEvents,
  metricsDaily,
  reports,
  roles,
  tenants,
  users,
} from "./schema";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const CAMPAIGNS = DEMO_CAMPAIGNS;

export function seedDatabase(dbs: DbService) {
  const { db, raw } = dbs;
  const count = raw.prepare("SELECT COUNT(*) AS n FROM tenants").get() as { n: number };
  if (count.n > 0) return;

  const now = nowIso();
  const today = todayJakarta();

  const [tenant] = db
    .insert(tenants)
    .values({
      name: "Nusantara Creative",
      slug: "nusantara-creative",
      plan: "professional",
      subscriptionStatus: "active",
      subscriptionEndsAt: new Date(Date.now() + 11 * 86_400_000).toISOString(),
      billingCycle: "monthly",
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .all();

  const adminRole = db
    .insert(roles)
    .values({
      tenantId: tenant.id,
      name: "Admin Perusahaan",
      description: "Akses penuh ke seluruh fitur dan pengaturan perusahaan.",
      permissions: JSON.stringify(ALL_PERMISSIONS),
      isSystem: true,
      createdAt: now,
    })
    .returning()
    .all()[0];

  const mediaBuyerRole = db
    .insert(roles)
    .values({
      tenantId: tenant.id,
      name: "Media Buyer",
      description: "Mengelola akun iklan, kampanye, agen AI, dan laporan.",
      permissions: JSON.stringify([
        "dashboard:view",
        "accounts:view",
        "accounts:manage",
        "campaigns:view",
        "campaigns:sync",
        "campaigns:manage",
        "agent:use",
        "reports:view",
        "reports:manage",
      ]),
      isSystem: false,
      createdAt: now,
    })
    .returning()
    .all()[0];

  const analystRole = db
    .insert(roles)
    .values({
      tenantId: tenant.id,
      name: "Performance Analyst",
      description: "Melihat data, memakai agen AI, dan menyetujui usulan aksi.",
      permissions: JSON.stringify([
        "dashboard:view",
        "accounts:view",
        "campaigns:view",
        "agent:use",
        "agent:approve",
        "reports:view",
        "reports:manage",
      ]),
      isSystem: false,
      createdAt: now,
    })
    .returning()
    .all()[0];

  const demoPassword = hashPassword("DemoCuapi2026!");
  const [admin] = db
    .insert(users)
    .values({
      tenantId: tenant.id,
      roleId: adminRole.id,
      name: "Raka Pratama",
      email: "admin@cuapi.id",
      passwordHash: demoPassword,
      isTenantAdmin: true,
      status: "active",
      emailVerifiedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .all();

  db.insert(users)
    .values({
      tenantId: tenant.id,
      roleId: mediaBuyerRole.id,
      name: "Sinta Lestari",
      email: "staff@cuapi.id",
      passwordHash: demoPassword,
      isTenantAdmin: false,
      status: "active",
      emailVerifiedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  db.insert(users)
    .values({
      tenantId: tenant.id,
      roleId: analystRole.id,
      name: "Dimas Anggara",
      email: "analis@cuapi.id",
      passwordHash: demoPassword,
      isTenantAdmin: false,
      status: "active",
      emailVerifiedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  const accountSeeds = [
    { platform: "meta" as const, name: "Meta Ads — Nusantara Official", external: "act_1029384756", prefix: "m" },
    { platform: "google" as const, name: "Google Ads — Search & Performance Max", external: "812-345-6789", prefix: "g" },
    { platform: "tiktok" as const, name: "TikTok Ads — Spark Ads", external: "718293645", prefix: "tt" },
  ];

  const accountIdByPlatform = new Map<string, number>();
  for (const a of accountSeeds) {
    const [row] = db
      .insert(adAccounts)
      .values({
        tenantId: tenant.id,
        platform: a.platform,
        name: a.name,
        externalAccountId: a.external,
        accessTokenEnc: encryptSecret(`demo-access-token-${a.platform}-${a.external}`),
        refreshTokenEnc: encryptSecret(`demo-refresh-token-${a.platform}-${a.external}`),
        tokenExpiresAt: new Date(Date.now() + 45 * 86_400_000).toISOString(),
        currency: "IDR",
        timezone: "Asia/Jakarta",
        status: "active",
        source: "demo",
        lastSyncedAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
        createdAt: addDays(today, -100) + "T02:00:00.000Z",
        updatedAt: now,
      })
      .returning()
      .all();
    accountIdByPlatform.set(a.platform, row.id);
  }

  const campaignIdByKey = new Map<string, number>();
  const metricRows: (typeof metricsDaily.$inferInsert)[] = [];

  for (const c of CAMPAIGNS) {
    const accountId = accountIdByPlatform.get(c.platform)!;
    const prefix = accountSeeds.find((a) => a.platform === c.platform)!.prefix;
    const [row] = db
      .insert(campaigns)
      .values({
        tenantId: tenant.id,
        adAccountId: accountId,
        externalCampaignId: `${prefix}_${seedFrom(c.key).toString(36)}`,
        name: c.name,
        objective: c.objective,
        status: c.status,
        dailyBudget: c.budget,
        startDate: addDays(today, -120),
        endDate: null,
        createdAt: addDays(today, -120) + "T02:00:00.000Z",
        updatedAt: now,
      })
      .returning()
      .all();
    campaignIdByKey.set(c.key, row.id);

    const rand = rng(seedFrom(c.key));
    for (let i = 0; i < 90; i++) {
      if (c.pauseAfter !== undefined && i >= 90 - c.pauseAfter) continue;
      const date = addDays(today, i - 89);
      const progress = i / 89;
      let trendFactor = 1;
      if (c.trend === "declining") trendFactor = 1.35 - 0.7 * progress;
      if (c.trend === "improving") trendFactor = 0.8 + 0.45 * progress;
      const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
      const season = dow === 0 || dow === 6 ? 0.88 : 1.04;
      const spend = Math.round(c.budget * c.util * season * (0.88 + rand() * 0.24) * (0.92 + progress * 0.12));
      if (spend <= 0) continue;
      const roas = Math.max(0.15, c.roas * trendFactor * (0.86 + rand() * 0.28));
      const revenue = Math.round(spend * roas);
      const conversions = Math.max(1, Math.round(revenue / c.aov));
      const clicks = Math.max(conversions, Math.round((spend / c.cpc) * (0.9 + rand() * 0.2)));
      const impressions = Math.max(clicks * 10, Math.round((clicks / c.ctr) * (0.9 + rand() * 0.2)));
      metricRows.push({
        tenantId: tenant.id,
        adAccountId: accountId,
        campaignId: row.id,
        platform: c.platform,
        date,
        impressions,
        clicks,
        spend,
        conversions,
        conversionValue: revenue,
        createdAt: `${date}T23:59:00.000Z`,
      });
    }
  }

  for (let i = 0; i < metricRows.length; i += 200) {
    db.insert(metricsDaily).values(metricRows.slice(i, i + 200)).run();
  }

  // Kontak fiktif khusus perusahaan demo. Metrik iklan tetap berasal dari sinkronisasi.
  const examples = [
    ["Toko Kencana", "google-pmax", "qualified", 2500000, 1, "Kirim penawaran paket setelah demo produk."],
    ["Studio Anggrek", "meta-retargeting", "contacted", 1800000, 0, "Hubungi kembali untuk memastikan jumlah pesanan."],
    ["Kedai Selatan", "tiktok-spark", "new", 0, -1, "Menanyakan katalog produk."],
    ["Galeri Loka", "meta-retargeting", "won", 7200000, null, "Pembayaran sudah diterima."],
    ["Rumah Anyam", "google-brand", "lost", 0, null, "Memilih pemasok lain."],
  ] as const;
  examples.forEach(([name, key, stage, amount, next, note], i) => {
    const row = db.insert(leads).values({
      tenantId: tenant.id, ownerId: admin.id, campaignId: campaignIdByKey.get(key),
      name: `Contoh · ${name}`, email: `prospek${i+1}@example.com`, phone: "", stage, amount,
      followUp: next === null ? null : addDays(today, next), acquired: addDays(today, -i-1), updatedAt: now,
    }).returning().get();
    db.insert(leadEvents).values({leadId: row.id, stage, author: admin.name, note, createdAt: now}).run();
  });

  // Laporan contoh 7 hari terakhir.
  const from = addDays(today, -6);
  const to = today;
  const totals = raw
    .prepare(
      `SELECT COALESCE(SUM(spend),0) AS spend, COALESCE(SUM(conversion_value),0) AS revenue, COALESCE(SUM(clicks),0) AS clicks,
              COALESCE(SUM(impressions),0) AS impressions, COALESCE(SUM(conversions),0) AS conversions
       FROM metrics_daily WHERE tenant_id = ? AND date BETWEEN ? AND ?`,
    )
    .get(tenant.id, from, to) as { spend: number; revenue: number; clicks: number; impressions: number; conversions: number };

  const platformRows = raw
    .prepare(
      `SELECT platform, SUM(spend) AS spend, SUM(conversion_value) AS revenue, SUM(conversions) AS conversions
       FROM metrics_daily WHERE tenant_id = ? AND date BETWEEN ? AND ? GROUP BY platform ORDER BY spend DESC`,
    )
    .all(tenant.id, from, to) as { platform: string; spend: number; revenue: number; conversions: number }[];

  const campaignRows = raw
    .prepare(
      `SELECT c.name, a.platform, SUM(m.spend) AS spend, SUM(m.conversion_value) AS revenue
       FROM metrics_daily m JOIN campaigns c ON c.id = m.campaign_id JOIN ad_accounts a ON a.id = c.ad_account_id
       WHERE m.tenant_id = ? AND m.date BETWEEN ? AND ? GROUP BY c.id ORDER BY revenue DESC LIMIT 5`,
    )
    .all(tenant.id, from, to) as { name: string; platform: string; spend: number; revenue: number }[];

  const rp = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;
  const roas = totals.spend ? totals.revenue / totals.spend : 0;
  const reportContent = {
    ringkasan: `Selama ${from} sampai ${to}, total belanja iklan ${rp(totals.spend)} menghasilkan nilai konversi ${rp(totals.revenue)} dengan ROAS ${roas.toFixed(2)}x.`,
    sections: [
      {
        type: "kpi",
        title: "Ringkasan Kinerja",
        items: [
          { label: "Belanja Iklan", value: rp(totals.spend) },
          { label: "Nilai Konversi", value: rp(totals.revenue) },
          { label: "ROAS", value: `${roas.toFixed(2)}x` },
          { label: "Konversi", value: totals.conversions.toLocaleString("id-ID") },
          { label: "Klik", value: totals.clicks.toLocaleString("id-ID") },
          { label: "CTR", value: `${((totals.clicks / Math.max(1, totals.impressions)) * 100).toFixed(2)}%` },
        ],
      },
      {
        type: "table",
        title: "Performa per Platform",
        columns: ["Platform", "Belanja", "Nilai Konversi", "ROAS", "Konversi"],
        rows: platformRows.map((p) => [
          p.platform === "meta" ? "Meta Ads" : p.platform === "google" ? "Google Ads" : "TikTok Ads",
          rp(p.spend),
          rp(p.revenue),
          `${(p.revenue / Math.max(1, p.spend)).toFixed(2)}x`,
          p.conversions.toLocaleString("id-ID"),
        ]),
      },
      {
        type: "table",
        title: "Kampanye dengan Kontribusi Terbesar",
        columns: ["Kampanye", "Platform", "Belanja", "Nilai Konversi", "ROAS"],
        rows: campaignRows.map((c) => [
          c.name,
          c.platform === "meta" ? "Meta" : c.platform === "google" ? "Google" : "TikTok",
          rp(c.spend),
          rp(c.revenue),
          `${(c.revenue / Math.max(1, c.spend)).toFixed(2)}x`,
        ]),
      },
      {
        type: "list",
        title: "Rekomendasi",
        items: [
          "Tinjau kampanye dengan ROAS di bawah 1,5x. Agen AI dapat menyiapkan usulan penjedaan atau penurunan anggaran untuk disetujui.",
          "Alihkan sebagian anggaran dari kampanye berkinerja rendah ke kampanye dengan ROAS tinggi seperti Search — Merek Utama.",
          "Uji kreatif baru pada kampanye Meta dan TikTok dengan CTR rendah sebelum menambah anggaran.",
        ],
      },
      {
        type: "paragraph",
        title: "Catatan Metodologi",
        text: "Data pada laporan contoh ini merupakan data sintetis/demo yang dihasilkan sistem untuk keperluan demonstrasi. Nilai konversi dihitung dari atribusi platform masing-masing.",
      },
    ],
  };

  db.insert(reports)
    .values({
      tenantId: tenant.id,
      title: "Laporan Performa Mingguan",
      type: "performance",
      platform: null,
      periodStart: from,
      periodEnd: to,
      summary: reportContent.ringkasan,
      content: JSON.stringify(reportContent),
      status: "final",
      createdBy: admin.id,
      createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    })
    .run();

  // Thread agen contoh + usulan yang menunggu persetujuan manusia.
  const [thread] = db
    .insert(agentThreads)
    .values({
      tenantId: tenant.id,
      userId: admin.id,
      title: "Analisis performa 30 hari terakhir",
      createdAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      updatedAt: new Date(Date.now() - 5 * 3_600_000 + 30_000).toISOString(),
    })
    .returning()
    .all();

  const trace = [
    { type: "plan", title: "Rencana", detail: "1) Ambil ringkasan 30 hari. 2) Diagnosis kampanye bermasalah dan peluang. 3) Siapkan usulan aksi untuk disetujui manusia." },
    { type: "tool", title: "get_dashboard_overview", tool: "get_dashboard_overview", detail: "Membaca agregat metrik dari database", args: { from: addDays(today, -29), to: today }, result: "ROAS keseluruhan 2,4x; belanja terbesar di Google Performance Max dan Meta Advantage+." },
    { type: "tool", title: "diagnose_campaigns", tool: "diagnose_campaigns", detail: "Mendeteksi pemborosan anggaran dan peluang scaling", args: { from: addDays(today, -29), to: today }, result: "2 kampanye dengan ROAS di bawah 1x dan 2 peluang peningkatan anggaran." },
    { type: "proposal", title: "2 usulan dibuat", detail: "Usulan tidak dijalankan otomatis. Menunggu persetujuan Anda di panel Persetujuan." },
  ];

  db.insert(agentMessages)
    .values([
      {
        threadId: thread.id,
        tenantId: tenant.id,
        role: "user",
        content: "Tolong analisis performa iklan 30 hari terakhir dan sarankan tindakan.",
        createdAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      },
      {
        threadId: thread.id,
        tenantId: tenant.id,
        role: "assistant",
        content:
          "Saya sudah membaca data 30 hari terakhir. Dua kampanye membakar anggaran dengan ROAS di bawah 1x: **Advantage+ — Katalog Dinamis** (Meta) dan **In-Feed — Koleksi Ramadan** (TikTok). Sementara itu **Search — Merek Utama** (Google) punya ROAS tertinggi namun anggarannya paling kecil.\n\nSaya menyiapkan 2 usulan aksi: menjeda kampanye Advantage+ dan menaikkan anggaran Search — Merek Utama dari Rp700.000 menjadi Rp1.000.000 per hari. Tidak ada perubahan yang dijalankan sebelum Anda menyetujuinya.",
        trace: JSON.stringify(trace),
        createdAt: new Date(Date.now() - 5 * 3_600_000 + 30_000).toISOString(),
      },
    ])
    .run();

  const metaAdvantage = campaignIdByKey.get("meta-advantage")!;
  const googleBrand = campaignIdByKey.get("google-brand")!;
  db.insert(agentProposals)
    .values([
      {
        tenantId: tenant.id,
        threadId: thread.id,
        campaignId: metaAdvantage,
        actionType: "pause_campaign",
        title: "Jeda kampanye Advantage+ — Katalog Dinamis",
        description: "Kampanye Meta dengan ROAS 0,86x dan belanja tinggi selama 30 hari terakhir.",
        payload: JSON.stringify({ campaignId: metaAdvantage, action: "pause" }),
        rationale: "ROAS 30 hari di bawah 1x berarti setiap Rp1 belanja menghasilkan kurang dari Rp1 nilai konversi. Tren ROAS juga menurun.",
        risk: "Kehilangan sebagian trafik katalog. Dapat diaktifkan kembali kapan saja dari halaman Kampanye.",
        status: "pending",
        createdBy: admin.id,
        createdAt: new Date(Date.now() - 5 * 3_600_000 + 30_000).toISOString(),
      },
      {
        tenantId: tenant.id,
        threadId: thread.id,
        campaignId: googleBrand,
        actionType: "update_budget",
        title: "Naikkan anggaran Search — Merek Utama menjadi Rp1.000.000/hari",
        description: "Anggaran saat ini Rp700.000/hari. Usulan kenaikan +42,9% untuk menangkap permintaan merek dengan ROAS tertinggi (7,2x).",
        payload: JSON.stringify({ campaignId: googleBrand, action: "update_budget", newDailyBudget: 1_000_000, previousDailyBudget: 700_000 }),
        rationale: "ROAS 7,2x jauh di atas rata-rata akun (2,4x) dan kampanye ini dibatasi anggaran harian.",
        risk: "Kenaikan belanja hingga Rp300.000/hari. Pantau ROAS 3 hari setelah perubahan.",
        status: "pending",
        createdBy: admin.id,
        createdAt: new Date(Date.now() - 5 * 3_600_000 + 31_000).toISOString(),
      },
    ])
    .run();

  db.insert(invoices)
    .values({
      tenantId: tenant.id,
      plan: "professional",
      billingCycle: "monthly",
      amount: 299_000,
      status: "paid",
      externalId: "CUAPI-INV-DEMO-0001",
      invoiceUrl: null,
      paymentMethod: "VIRTUAL_ACCOUNT",
      paidAt: new Date(Date.now() - 19 * 86_400_000).toISOString(),
      createdBy: admin.id,
      createdAt: new Date(Date.now() - 19 * 86_400_000).toISOString(),
    })
    .run();

  db.insert(auditLogs)
    .values([
      {
        tenantId: tenant.id,
        userId: admin.id,
        action: "subscription.activated",
        detail: "Paket Profesional aktif melalui pembayaran demo.",
        createdAt: new Date(Date.now() - 19 * 86_400_000).toISOString(),
      },
      {
        tenantId: tenant.id,
        userId: admin.id,
        action: "agent.thread.created",
        detail: "Percakapan agen contoh dibuat oleh seed demo.",
        createdAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      },
    ])
    .run();

  console.log(`[seed] Demo tenant siap: admin@cuapi.id / DemoCuapi2026! (${metricRows.length} baris metrik)`);
  void sql;
}
