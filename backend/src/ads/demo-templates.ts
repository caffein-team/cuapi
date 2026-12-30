export type DemoCampaignTemplate = {
  key: string;
  platform: "meta" | "google" | "tiktok";
  name: string;
  objective: string;
  budget: number;
  status: "ACTIVE" | "PAUSED";
  roas: number;
  util: number;
  cpc: number;
  ctr: number;
  cvr: number;
  aov: number;
  trend: "stable" | "improving" | "declining";
  pauseAfter?: number;
};

/** Data sintetis deterministik untuk mode demo dan seed database. */
export const DEMO_CAMPAIGNS: DemoCampaignTemplate[] = [
  { key: "meta-prospecting", platform: "meta", name: "Prospecting — Video Views → Conversions", objective: "CONVERSIONS", budget: 1_500_000, status: "ACTIVE", roas: 3.4, util: 0.85, cpc: 3200, ctr: 0.018, cvr: 0.028, aov: 285_000, trend: "improving" },
  { key: "meta-retargeting", platform: "meta", name: "Retargeting — Keranjang Terbengkalai", objective: "CONVERSIONS", budget: 600_000, status: "ACTIVE", roas: 5.6, util: 0.9, cpc: 2600, ctr: 0.026, cvr: 0.065, aov: 310_000, trend: "stable" },
  { key: "meta-advantage", platform: "meta", name: "Advantage+ — Katalog Dinamis", objective: "SALES", budget: 1_200_000, status: "ACTIVE", roas: 0.86, util: 0.95, cpc: 5400, ctr: 0.011, cvr: 0.011, aov: 250_000, trend: "declining" },
  { key: "meta-traffic", platform: "meta", name: "Traffic — Artikel Blog", objective: "TRAFFIC", budget: 250_000, status: "PAUSED", roas: 0.62, util: 0.8, cpc: 2200, ctr: 0.009, cvr: 0.008, aov: 190_000, trend: "stable", pauseAfter: 35 },
  { key: "google-brand", platform: "google", name: "Search — Merek Utama", objective: "SEARCH", budget: 700_000, status: "ACTIVE", roas: 7.2, util: 0.92, cpc: 3100, ctr: 0.085, cvr: 0.075, aov: 330_000, trend: "stable" },
  { key: "google-bestseller", platform: "google", name: "Search — Produk Best Seller", objective: "SEARCH", budget: 1_400_000, status: "ACTIVE", roas: 2.7, util: 0.9, cpc: 4800, ctr: 0.042, cvr: 0.034, aov: 360_000, trend: "improving" },
  { key: "google-pmax", platform: "google", name: "Performance Max — Semua Produk", objective: "PERFORMANCE_MAX", budget: 1_800_000, status: "ACTIVE", roas: 1.28, util: 0.94, cpc: 6200, ctr: 0.021, cvr: 0.016, aov: 300_000, trend: "declining" },
  { key: "google-display", platform: "google", name: "Display — Remarketing", objective: "DISPLAY", budget: 400_000, status: "ACTIVE", roas: 4.1, util: 0.8, cpc: 1800, ctr: 0.012, cvr: 0.052, aov: 280_000, trend: "stable" },
  { key: "tiktok-spark", platform: "tiktok", name: "Spark Ads — UGC Viralis", objective: "CONVERSIONS", budget: 900_000, status: "ACTIVE", roas: 3.2, util: 0.88, cpc: 2400, ctr: 0.016, cvr: 0.028, aov: 270_000, trend: "improving" },
  { key: "tiktok-infeed", platform: "tiktok", name: "In-Feed — Koleksi Ramadan", objective: "CONVERSIONS", budget: 1_100_000, status: "ACTIVE", roas: 0.78, util: 0.93, cpc: 3600, ctr: 0.01, cvr: 0.01, aov: 230_000, trend: "declining" },
  { key: "tiktok-live", platform: "tiktok", name: "Live Shopping — Traffic", objective: "TRAFFIC", budget: 500_000, status: "ACTIVE", roas: 2.3, util: 0.82, cpc: 2100, ctr: 0.019, cvr: 0.024, aov: 245_000, trend: "stable" },
  { key: "tiktok-search", platform: "tiktok", name: "Search Ads — Brand Defense", objective: "SEARCH", budget: 300_000, status: "PAUSED", roas: 1.9, util: 0.75, cpc: 1700, ctr: 0.032, cvr: 0.033, aov: 240_000, trend: "stable", pauseAfter: 35 },
];

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function templateForName(name: string): DemoCampaignTemplate | undefined {
  return DEMO_CAMPAIGNS.find((t) => t.name === name);
}

/** Menghasilkan metrik harian deterministik untuk kampanye demo. */
export function demoDailyMetric(input: {
  campaignId: number;
  externalCampaignId: string;
  name: string;
  dailyBudget: number;
  status: string;
  startDate: string | null;
  date: string;
}) {
  const template = templateForName(input.name);
  const base = template ?? {
    roas: 2.4,
    util: 0.82,
    cpc: 2800,
    ctr: 0.015,
    cvr: 0.025,
    aov: 260_000,
    trend: "stable" as const,
  };
  if (input.status === "PAUSED" || input.status === "ENDED") return null;
  const rand = mulberry(hashSeed(`${input.externalCampaignId}|${input.date}`));
  const start = input.startDate ?? input.date;
  const elapsed = Math.max(0, Math.floor((Date.parse(`${input.date}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000));
  const progress = Math.min(1, Math.max(0, elapsed / 89));
  let trendFactor = 1;
  if (base.trend === "declining") trendFactor = 1.35 - 0.7 * progress;
  if (base.trend === "improving") trendFactor = 0.8 + 0.45 * progress;
  const dow = new Date(`${input.date}T00:00:00Z`).getUTCDay();
  const season = dow === 0 || dow === 6 ? 0.88 : 1.04;
  const budget = input.dailyBudget || 500_000;
  const spend = Math.round(budget * base.util * season * (0.88 + rand() * 0.24) * (0.92 + progress * 0.12));
  if (spend <= 0) return null;
  const roas = Math.max(0.15, base.roas * trendFactor * (0.86 + rand() * 0.28));
  const revenue = Math.round(spend * roas);
  const conversions = Math.max(1, Math.round(revenue / base.aov));
  const clicks = Math.max(conversions, Math.round((spend / base.cpc) * (0.9 + rand() * 0.2)));
  const impressions = Math.max(clicks * 10, Math.round((clicks / base.ctr) * (0.9 + rand() * 0.2)));
  return { impressions, clicks, spend, conversions, conversionValue: revenue };
}
