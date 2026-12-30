export type Platform = "meta" | "google" | "tiktok";
export type PlanId = "free" | "professional" | "enterprise";
export type BillingCycle = "monthly" | "yearly";

/* ------------------------------- Auth -------------------------------- */

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  avatarUrl: string | null;
  provider: string;
  isTenantAdmin: boolean;
  status: string;
  createdAt: string;
  roleName: string;
  permissions: string[];
};

export type Tenant = {
  id: number;
  name: string;
  slug: string;
  plan: PlanId;
  subscriptionStatus: string;
  subscriptionEndsAt: string | null;
  createdAt: string;
};

export type AuthResponse = { token: string; user: AuthUser; tenant: Tenant };
export type MeResponse = { user: AuthUser; tenant: Tenant };

export type RegisterResponse = {
  email: string;
  requiresVerification: boolean;
  message: string;
  devCode?: string;
  expiresInSeconds?: number;
};

export type ResendOtpResponse = { message: string; devCode?: string; expiresInSeconds?: number };

/* ------------------------------ Analytics ---------------------------- */

export type Periode = { from: string; to: string; label: string; days: number; prevFrom?: string; prevTo?: string };

export type RingkasanMetrik = {
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
  ctrPct: number;
  cpc: number;
  cpm: number;
  valuePerConversion: number;
  cvrPct: number;
  cpa: number;
};

export type BarisRiwayat = RingkasanMetrik & { date: string };
export type RiwayatMetrik = { daily: BarisRiwayat[]; monthly: BarisRiwayat[] };

export type Perbandingan = {
  spend: number | null;
  revenue: number | null;
  roas: number | null;
  conversions: number | null;
  clicks: number | null;
  ctr: number | null;
};

export type Harian = {
  date: string;
  label: string;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
};

export type PlatformBreakdown = {
  platform: Platform;
  name: string;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
  ctrPct: number;
  cpc: number;
  shareSpendPct: number;
};

export type KampanyePerforma = {
  id: number;
  name: string;
  status: "ACTIVE" | "PAUSED" | "ENDED" | string;
  objective: string;
  dailyBudget: number;
  startDate: string | null;
  accountId: number;
  accountName: string;
  platform: Platform;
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
  platform: Platform;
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

export type PerhatianItem = {
  id: string;
  campaignId: number;
  jenis: "rugi" | "awas";
  judul: string;
  keterangan: string;
  tujuan: string;
};

export type RingkasanDashboard = {
  mode: "demo" | "live";
  periode: Periode;
  filter: { platform: Platform | null };
  ringkasan: RingkasanMetrik;
  perbandingan: Perbandingan;
  sebelumnya: { spend: number; revenue: number; roas: number; conversions: number };
  harian: Harian[];
  history: RiwayatMetrik;
  platform: PlatformBreakdown[];
  kampanyeTeratas: KampanyePerforma[];
  perhatian: PerhatianItem[];
  diagnosis: DiagnosisItem[];
  peluang: DiagnosisItem[];
  akun: {
    total: number;
    perPlatform: { meta: number; google: number; tiktok: number };
    performa: { id: number; name: string; platform: Platform; spend: number; revenue: number; roas: number }[];
  };
  pendingProposals: number;
  adaData: boolean;
};

/* ------------------------------ Accounts ----------------------------- */

export type AkunIklan = {
  id: number;
  platform: Platform;
  name: string;
  externalAccountId: string;
  currency: string;
  timezone: string;
  status: "active" | "disconnected" | string;
  source: string;
  hasAccessToken: boolean;
  hasRefreshToken: boolean;
  accessTokenMasked: string | null;
  refreshTokenMasked: string | null;
  tokenExpiresAt: string | null;
  lastSyncedAt: string | null;
  createdAt: string;
  campaignCount: number;
  activeCampaigns: number;
  spend30: number;
  revenue30: number;
  roas30: number;
};

export type LogSinkron = {
  id: number;
  accountId: number;
  accountName: string;
  platform: Platform;
  status: string;
  source: string;
  message: string;
  campaignsCount: number;
  metricsCount: number;
  createdAt: string;
};

export type AkunListResponse = { mode: "demo" | "live"; accounts: AkunIklan[]; syncLogs: LogSinkron[] };

export type HasilSyncAkun = {
  accountId?: number;
  platform?: Platform;
  name?: string;
  source?: string;
  campaignsCount: number;
  metricsCount: number;
  message: string;
};

export type SyncAkunResponse = { result: HasilSyncAkun } & AkunListResponse;

export type SyncSemuaResponse = {
  results: { accountId: number; name: string; ok: boolean; message: string; metricsCount?: number }[];
} & AkunListResponse;

/* ------------------------------ Campaigns ---------------------------- */

export type KampanyeListResponse = {
  mode: "demo" | "live";
  periode: Periode;
  campaigns: KampanyePerforma[];
  accounts: { id: number; name: string; platform: Platform }[];
  platformSummary: PlatformBreakdown[];
  total: number;
  totalSpend: number;
  totalRevenue: number;
};

export type ProposalRingkas = {
  id: number;
  actionType: string;
  title: string;
  description: string;
  status: string;
  rationale: string;
  risk: string;
  createdAt: string;
  result: string | null;
};

export type DetailKampanyeResponse = {
  mode: "demo" | "live";
  periode: Periode;
  kampanye: KampanyePerforma;
  ringkasan: RingkasanMetrik;
  sebelumnya: RingkasanMetrik;
  perbandingan: { spend: number | null; revenue: number | null; roas: number | null; conversions: number | null };
  harian: Harian[];
  history: RiwayatMetrik;
  diagnosis: DiagnosisItem[];
  proposals: ProposalRingkas[];
};

/* ------------------------------- Reports ----------------------------- */

export type ReportSection =
  | { type: "paragraph"; title?: string; text: string }
  | { type: "kpi"; title: string; items: { label: string; value: string; hint?: string }[] }
  | { type: "table"; title: string; columns: string[]; rows: string[][] }
  | { type: "list"; title: string; items: string[] };

export type ReportContent = { ringkasan: string; sections: ReportSection[] };

export type ReportItem = {
  id: number;
  title: string;
  type: string;
  platform: Platform | null;
  periodStart: string;
  periodEnd: string;
  summary: string;
  status: string;
  createdBy: number | null;
  createdByName: string | null;
  createdAt: string;
};

export type ReportDetail = ReportItem & { content: ReportContent };
export type ReportListResponse = { reports: ReportItem[] };
export type ReportExportResponse = { filename: string; markdown: string };

/* ------------------------------- Billing ----------------------------- */

export type Paket = {
  id: PlanId;
  name: string;
  tagline: string;
  priceMonthly: number;
  priceYearly: number;
  popular?: boolean;
  limits: { accounts: number; staff: number; aiMessages: number };
  features: string[];
};

export type PaketListResponse = { plans: Paket[]; xenditConfigured: boolean; demoPayments: boolean };

export type Invoice = {
  id: number;
  tenantId: number;
  plan: PlanId;
  billingCycle: BillingCycle;
  amount: number;
  status: "pending" | "paid" | "expired" | "failed" | string;
  externalId: string;
  xenditInvoiceId: string | null;
  invoiceUrl: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  expiresAt: string | null;
  createdBy: number | null;
  createdAt: string;
};

export type LanggananResponse = {
  tenant: {
    id: number;
    name: string;
    plan: PlanId;
    planName: string;
    subscriptionStatus: string;
    subscriptionEndsAt: string | null;
    billingCycle: BillingCycle | null;
  };
  currentPlan: Paket;
  usage: {
    accounts: { used: number; limit: number };
    staff: { used: number; limit: number };
    campaigns: { used: number };
  };
  invoices: Invoice[];
  xenditConfigured: boolean;
  demoPayments: boolean;
  enforcementEnabled: boolean;
};

export type CheckoutResponse = { invoice: Invoice; demo: boolean; message: string };

/* -------------------------------- Team ------------------------------- */

export type PermissionInfo = { key: string; group: string; label: string };

export type AnggotaTim = {
  avatarUrl: string | null;
  id: number;
  name: string;
  email: string;
  isTenantAdmin: boolean;
  roleId: number | null;
  roleName: string;
  permissions: string[];
  status: "active" | "pending" | "suspended" | string;
  provider: string;
  lastLoginAt: string | null;
  createdAt: string;
};

export type Peran = {
  id: number;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  memberCount: number;
};

export type TimResponse = { members: AnggotaTim[]; roles: Peran[]; permissionCatalog: PermissionInfo[] };

export type Undangan = {
  id: number;
  email: string;
  roleName: string;
  sentAt: string;
  expiresAt: string;
  status: "pending" | "accepted" | "expired" | "cancelled";
};
export type Tahap = "new" | "contacted" | "qualified" | "won" | "lost";
export type FormProspek = {
  name: string;
  email: string;
  phone: string;
  ownerId: number | null;
  campaignId: number | null;
  stage: Tahap;
  acquired: string;
  followUp: string | null;
  amount: number;
  note?: string;
};
export type Prospek = FormProspek & { id: number; updatedAt: string };
export type SumberProspek = { id: number; name: string; platform: Platform; account: string };
export type CrmData = {
  leads: Prospek[];
  members: { id: number; name: string; status: string }[];
  campaigns: SumberProspek[];
};
export type HasilCrm = SumberProspek & { count: number; won: number; revenue: number; spend: number | null };

/* -------------------------------- Agent ------------------------------- */

export type TraceStep = {
  type: "plan" | "tool" | "proposal" | "llm" | "result";
  title: string;
  detail?: string;
  tool?: string;
  args?: unknown;
  result?: string;
  status?: "ok" | "error" | "pending";
};

export type PesanAgen = {
  id: number;
  role: "user" | "assistant";
  content: string;
  trace: TraceStep[];
  createdAt: string;
};

export type UsulanAgen = {
  id: number;
  threadId: number | null;
  campaignId: number | null;
  actionType: "pause_campaign" | "activate_campaign" | "update_budget" | string;
  title: string;
  description: string;
  payload: Record<string, unknown>;
  rationale: string;
  risk: string;
  status: "pending" | "approved" | "rejected" | "failed" | string;
  createdBy: number | null;
  decidedBy: number | null;
  decidedAt: string | null;
  executedAt: string | null;
  result: string | null;
  createdAt: string;
  campaignName?: string | null;
};

export type ThreadAgen = {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  preview: string;
  lastRole: string | null;
};

export type ThreadListResponse = { threads: ThreadAgen[] };
export type ThreadDetailResponse = {
  thread: { id: number; title: string; createdAt: string; updatedAt: string };
  messages: PesanAgen[];
  proposals: UsulanAgen[];
};

export type ChatAgenResponse = { threadId: number; message: PesanAgen; proposals: UsulanAgen[]; engine: string };

export type UsulanListResponse = {
  proposals: UsulanAgen[];
  counts: { pending: number; approved: number; rejected: number; failed: number };
};

export type AlatAgen = { name: string; label: string; description: string; category: "baca" | "tulis_aman" | "usulan" };
export type PengaturanAgen = { configured: boolean; model: string | null; updatedAt: string | null };
export type ModelGemini = { id: string; name: string };
export type AlatAgenResponse = { tools: AlatAgen[]; mode: "llm" | "local"; provider: string; model: string | null };

export type AuditLog = { id: number; action: string; detail: string; createdAt: string; userName: string | null };
export type AuditResponse = { logs: AuditLog[] };

export type SetujuiUsulanResponse = {
  message: string;
  proposal: UsulanAgen;
  campaign: { id: number; status: string; dailyBudget: number; before: { status: string; dailyBudget: number } };
};
