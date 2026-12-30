import type { AdAccount } from "../db/schema";

export type RemoteCampaign = {
  externalId: string;
  name: string;
  objective: string;
  status: "ACTIVE" | "PAUSED" | "ENDED";
  dailyBudget: number;
  startDate: string | null;
  endDate: string | null;
};

export type RemoteMetric = {
  campaignExternalId: string;
  date: string;
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
  conversionValue: number;
};

export type CampaignAction =
  | { type: "pause" }
  | { type: "activate" }
  | { type: "update_budget"; newDailyBudget: number };

export type LiveAccount = AdAccount & { accessToken: string | null; refreshToken: string | null };

export interface LiveAdsProvider {
  fetchCampaigns(account: LiveAccount): Promise<RemoteCampaign[]>;
  fetchMetrics(account: LiveAccount, from: string, to: string): Promise<RemoteMetric[]>;
  applyAction(account: LiveAccount, campaignExternalId: string, action: CampaignAction): Promise<void>;
}

async function httpJson<T>(url: string, init: RequestInit, label: string): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const message =
      (json as { error?: { message?: string }; message?: string } | null)?.error?.message ||
      (json as { message?: string } | null)?.message ||
      `HTTP ${res.status}`;
    throw new Error(`${label} gagal: ${message}`);
  }
  return json as T;
}

const mapStatus = (raw: string | undefined): "ACTIVE" | "PAUSED" | "ENDED" => {
  const s = (raw || "").toUpperCase();
  if (["ACTIVE", "ENABLED", "ENABLE", "CAMPAIGN_STATUS_ENABLE"].includes(s)) return "ACTIVE";
  if (["PAUSED", "DISABLE", "CAMPAIGN_STATUS_DISABLE"].includes(s)) return "PAUSED";
  return "ENDED";
};

/* ------------------------------------------------------------------ */
/* Meta Ads (Graph API)                                                */
/* ------------------------------------------------------------------ */

type MetaCampaign = {
  id: string;
  name: string;
  objective?: string;
  status?: string;
  daily_budget?: string;
  lifetime_budget?: string;
  start_time?: string;
  stop_time?: string;
};

type MetaInsight = {
  campaign_id: string;
  date_start: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
  actions?: { action_type: string; value: string }[];
  action_values?: { action_type: string; value: string }[];
};

const metaVersion = () => process.env.META_API_VERSION || "v24.0";
const metaAccountId = (external: string) => (external.startsWith("act_") ? external : `act_${external.replace(/\D/g, "")}`);

const metaProvider: LiveAdsProvider = {
  async fetchCampaigns(account) {
    if (!account.accessToken) throw new Error("Access token Meta belum diisi untuk akun ini.");
    const url = new URL(`https://graph.facebook.com/${metaVersion()}/${metaAccountId(account.externalAccountId)}/campaigns`);
    url.searchParams.set("fields", "id,name,objective,status,daily_budget,lifetime_budget,start_time,stop_time");
    url.searchParams.set("limit", "200");
    url.searchParams.set("access_token", account.accessToken);
    const json = await httpJson<{ data?: MetaCampaign[] }>(url.toString(), { method: "GET" }, "Meta Ads");
    const divisor = account.currency === "IDR" ? 1 : 100;
    return (json.data || []).map((c) => ({
      externalId: c.id,
      name: c.name,
      objective: c.objective || "CONVERSIONS",
      status: mapStatus(c.status),
      dailyBudget: Math.round(Number(c.daily_budget || c.lifetime_budget || 0) / divisor),
      startDate: c.start_time?.slice(0, 10) ?? null,
      endDate: c.stop_time?.slice(0, 10) ?? null,
    }));
  },
  async fetchMetrics(account, from, to) {
    if (!account.accessToken) throw new Error("Access token Meta belum diisi untuk akun ini.");
    const url = new URL(`https://graph.facebook.com/${metaVersion()}/${metaAccountId(account.externalAccountId)}/insights`);
    url.searchParams.set("level", "campaign");
    url.searchParams.set("fields", "campaign_id,date_start,spend,impressions,clicks,actions,action_values");
    url.searchParams.set("time_range", JSON.stringify({ since: from, until: to }));
    url.searchParams.set("time_increment", "1");
    url.searchParams.set("limit", "500");
    url.searchParams.set("access_token", account.accessToken);
    const json = await httpJson<{ data?: MetaInsight[] }>(url.toString(), { method: "GET" }, "Meta Ads insights");
    const purchaseTypes = new Set(["purchase", "omni_purchase", "offsite_conversion.fb_pixel_purchase", "onsite_web_purchase"]);
    return (json.data || []).map((row) => {
      const conv = (row.actions || []).filter((a) => purchaseTypes.has(a.action_type)).reduce((sum, a) => sum + Number(a.value || 0), 0);
      const value = (row.action_values || []).filter((a) => purchaseTypes.has(a.action_type)).reduce((sum, a) => sum + Number(a.value || 0), 0);
      return {
        campaignExternalId: row.campaign_id,
        date: row.date_start,
        impressions: Number(row.impressions || 0),
        clicks: Number(row.clicks || 0),
        spend: Math.round(Number(row.spend || 0)),
        conversions: Math.round(conv),
        conversionValue: Math.round(value),
      };
    });
  },
  async applyAction(account, campaignExternalId, action) {
    if (!account.accessToken) throw new Error("Access token Meta belum diisi untuk akun ini.");
    const body: Record<string, string> = { access_token: account.accessToken };
    if (action.type === "pause") body.status = "PAUSED";
    else if (action.type === "activate") body.status = "ACTIVE";
    else {
      const divisor = account.currency === "IDR" ? 1 : 100;
      body.daily_budget = String(Math.round(action.newDailyBudget * divisor));
    }
    await httpJson(`https://graph.facebook.com/${metaVersion()}/${campaignExternalId}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body).toString(),
    }, "Meta Ads");
  },
};

/* ------------------------------------------------------------------ */
/* Google Ads API                                                      */
/* ------------------------------------------------------------------ */

type GoogleChunk = { results?: Record<string, unknown>[] };

async function googleAccessToken(account: LiveAccount): Promise<string> {
  const clientId = process.env.GOOGLE_ADS_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_ADS_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  if (account.refreshToken && clientId && clientSecret) {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: account.refreshToken,
        grant_type: "refresh_token",
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const json = (await res.json()) as { access_token?: string; error_description?: string };
    if (!res.ok || !json.access_token) throw new Error(`Refresh token Google gagal: ${json.error_description || res.status}`);
    return json.access_token;
  }
  if (account.accessToken) return account.accessToken;
  throw new Error("Access token / refresh token Google belum diisi untuk akun ini.");
}

async function googleSearch(account: LiveAccount, query: string): Promise<Record<string, unknown>[]> {
  const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
  if (!developerToken) throw new Error("GOOGLE_ADS_DEVELOPER_TOKEN belum diatur di server.");
  const token = await googleAccessToken(account);
  const customerId = account.externalAccountId.replace(/\D/g, "");
  const version = process.env.GOOGLE_ADS_API_VERSION || "v23";
  const chunks = await httpJson<GoogleChunk[]>(
    `https://googleads.googleapis.com/${version}/customers/${customerId}/googleAds:searchStream`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "developer-token": developerToken,
        "login-customer-id": process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID?.replace(/\D/g, "") || customerId,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    },
    "Google Ads",
  );
  return (chunks || []).flatMap((c) => c.results || []);
}

const googleStatus = (raw: unknown): "ACTIVE" | "PAUSED" | "ENDED" =>
  raw === "ENABLED" ? "ACTIVE" : raw === "PAUSED" ? "PAUSED" : "ENDED";

const googleProvider: LiveAdsProvider = {
  async fetchCampaigns(account) {
    const rows = await googleSearch(
      account,
      `SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, campaign_budget.amount_micros, campaign.start_date, campaign.end_date FROM campaign WHERE campaign.status != 'REMOVED'`,
    );
    return rows.map((r) => {
      const campaign = (r.campaign || {}) as Record<string, unknown>;
      const budget = (r.campaignBudget || {}) as Record<string, unknown>;
      const start = String(campaign.startDate || "");
      const end = String(campaign.endDate || "");
      return {
        externalId: String(campaign.id),
        name: String(campaign.name || `Campaign ${campaign.id}`),
        objective: String(campaign.advertisingChannelType || "SEARCH"),
        status: googleStatus(campaign.status),
        dailyBudget: Math.round(Number(budget.amountMicros || 0) / 1_000_000),
        startDate: /^\d{8}$/.test(start) ? `${start.slice(0, 4)}-${start.slice(4, 6)}-${start.slice(6, 8)}` : null,
        endDate: /^\d{8}$/.test(end) ? `${end.slice(0, 4)}-${end.slice(4, 6)}-${end.slice(6, 8)}` : null,
      };
    });
  },
  async fetchMetrics(account, from, to) {
    const rows = await googleSearch(
      account,
      `SELECT campaign.id, segments.date, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.conversions_value FROM campaign WHERE segments.date BETWEEN '${from}' AND '${to}' AND campaign.status != 'REMOVED'`,
    );
    return rows.map((r) => {
      const campaign = (r.campaign || {}) as Record<string, unknown>;
      const segments = (r.segments || {}) as Record<string, unknown>;
      const metrics = (r.metrics || {}) as Record<string, unknown>;
      return {
        campaignExternalId: String(campaign.id),
        date: String(segments.date || from),
        impressions: Number(metrics.impressions || 0),
        clicks: Number(metrics.clicks || 0),
        spend: Math.round(Number(metrics.costMicros || 0) / 1_000_000),
        conversions: Math.round(Number(metrics.conversions || 0)),
        conversionValue: Math.round(Number(metrics.conversionsValue || 0)),
      };
    });
  },
  async applyAction(account, campaignExternalId, action) {
    if (action.type === "update_budget") {
      throw new Error("Perubahan anggaran live Google Ads belum didukung lewat API ini. Ubah di Google Ads atau tampilkan usulan sebagai catatan.");
    }
    const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
    if (!developerToken) throw new Error("GOOGLE_ADS_DEVELOPER_TOKEN belum diatur di server.");
    const token = await googleAccessToken(account);
    const customerId = account.externalAccountId.replace(/\D/g, "");
    const version = process.env.GOOGLE_ADS_API_VERSION || "v23";
    await httpJson(
      `https://googleads.googleapis.com/${version}/customers/${customerId}/campaigns:mutate`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "developer-token": developerToken,
          "login-customer-id": process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID?.replace(/\D/g, "") || customerId,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          operations: [
            {
              update: { resourceName: `customers/${customerId}/campaigns/${campaignExternalId}`, status: action.type === "pause" ? "PAUSED" : "ENABLED" },
              updateMask: "status",
            },
          ],
        }),
      },
      "Google Ads",
    );
  },
};

/* ------------------------------------------------------------------ */
/* TikTok Ads API                                                      */
/* ------------------------------------------------------------------ */

type TikTokResponse<T> = { code: number; message?: string; data?: T };

const tiktokBase = () => process.env.TIKTOK_API_BASE || "https://business-api.tiktok.com/open_api/v1.3";

async function tiktokGet<T>(account: LiveAccount, path: string, params: Record<string, string>): Promise<T> {
  if (!account.accessToken) throw new Error("Access token TikTok belum diisi untuk akun ini.");
  const url = new URL(`${tiktokBase()}${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const json = await httpJson<TikTokResponse<T>>(url.toString(), { method: "GET", headers: { "Access-Token": account.accessToken } }, "TikTok Ads");
  if (json.code !== 0) throw new Error(`TikTok Ads gagal: ${json.message || `code ${json.code}`}`);
  return json.data as T;
}

const tiktokProvider: LiveAdsProvider = {
  async fetchCampaigns(account) {
    const data = await tiktokGet<{ list?: Record<string, unknown>[] }>(account, "/campaign/get/", {
      advertiser_id: account.externalAccountId,
      page_size: "200",
    });
    return (data.list || []).map((c) => ({
      externalId: String(c.campaign_id),
      name: String(c.campaign_name || `Campaign ${c.campaign_id}`),
      objective: String(c.objective_type || "CONVERSIONS"),
      status: mapStatus(String(c.operation_status || c.status || "")),
      dailyBudget: Math.round(Number(c.budget || 0)),
      startDate: typeof c.start_time === "string" ? c.start_time.slice(0, 10) : null,
      endDate: typeof c.end_time === "string" ? c.end_time.slice(0, 10) : null,
    }));
  },
  async fetchMetrics(account, from, to) {
    const data = await tiktokGet<{ list?: { dimensions?: Record<string, string>; metrics?: Record<string, string | number>; stat_time_day?: string }[] }>(
      account,
      "/report/integrated/get/",
      {
        advertiser_id: account.externalAccountId,
        report_type: "BASIC",
        data_level: "CAMPAIGN",
        dimensions: JSON.stringify(["campaign_id"]),
        metrics: JSON.stringify(["spend", "impressions", "clicks", "conversions", "conversion_value"]),
        start_date: from,
        end_date: to,
        page_size: "1000",
      },
    );
    return (data.list || []).map((row) => {
      const m = row.metrics || {};
      return {
        campaignExternalId: String(row.dimensions?.campaign_id || ""),
        date: String(row.stat_time_day || from).slice(0, 10),
        impressions: Number(m.impressions || 0),
        clicks: Number(m.clicks || 0),
        spend: Math.round(Number(m.spend || 0)),
        conversions: Math.round(Number(m.conversions ?? m.conversion ?? m.complete_payment ?? 0)),
        conversionValue: Math.round(Number(m.conversion_value ?? m.complete_payment_value ?? 0)),
      };
    });
  },
  async applyAction(account, campaignExternalId, action) {
    if (action.type === "update_budget") {
      throw new Error("Perubahan anggaran live TikTok Ads belum didukung lewat API ini. Ubah di TikTok Ads Manager.");
    }
    if (!account.accessToken) throw new Error("Access token TikTok belum diisi untuk akun ini.");
    const json = await httpJson<TikTokResponse<unknown>>(
      `${tiktokBase()}/campaign/update/`,
      {
        method: "POST",
        headers: { "Access-Token": account.accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({
          advertiser_id: account.externalAccountId,
          campaign_id: campaignExternalId,
          operation_status: action.type === "pause" ? "DISABLE" : "ENABLE",
        }),
      },
      "TikTok Ads",
    );
    if (json.code !== 0) throw new Error(`TikTok Ads gagal: ${json.message || `code ${json.code}`}`);
  },
};

export const LIVE_PROVIDERS: Record<string, LiveAdsProvider | undefined> = {
  meta: metaProvider,
  google: googleProvider,
  tiktok: tiktokProvider,
};
