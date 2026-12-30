import { API_URL } from "@/lib/konfigurasi";
import type {
  AkunListResponse,
  AlatAgenResponse,
  PengaturanAgen,
  ModelGemini,
  AuditResponse,
  AuthResponse,
  ChatAgenResponse,
  CheckoutResponse,
  DetailKampanyeResponse,
  KampanyeListResponse,
  LanggananResponse,
  MeResponse,
  PaketListResponse,
  RegisterResponse,
  ReportDetail,
  RingkasanDashboard,
  UsulanAgen,
  ReportExportResponse,
  ReportItem,
  ReportListResponse,
  ResendOtpResponse,
  SetujuiUsulanResponse,
  SyncAkunResponse,
  SyncSemuaResponse,
  ThreadDetailResponse,
  ThreadListResponse,
  TimResponse,
  Undangan,
  CrmData,
  HasilCrm,
  FormProspek,
  Prospek,
  Tahap,
  UsulanListResponse,
} from "@/lib/tipe";

const KUNCI_TOKEN = "cuapi_token";
let tokenMemori: string | null = null;

/** Token JWT disimpan di localStorage (untuk header Authorization) dan cookie non-httpOnly (untuk penjaga rute di proxy.ts). */
export function bacaToken(): string | null {
  if (tokenMemori) return tokenMemori;
  if (typeof window === "undefined") return null;
  try {
    tokenMemori = localStorage.getItem(KUNCI_TOKEN);
  } catch {
    tokenMemori = null;
  }
  return tokenMemori;
}

export function simpanToken(token: string | null) {
  tokenMemori = token;
  if (typeof window === "undefined") return;
  try {
    if (token) {
      localStorage.setItem(KUNCI_TOKEN, token);
      document.cookie = `${KUNCI_TOKEN}=${encodeURIComponent(token)}; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`;
    } else {
      localStorage.removeItem(KUNCI_TOKEN);
      document.cookie = `${KUNCI_TOKEN}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  } catch {
    // Penyimpanan browser bisa diblokir (mode privat ketat); sesi tetap berjalan di memori.
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(pesan: string, status: number, code?: string) {
    super(pesan);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type OpsiMinta = { method?: string; isi?: unknown; token?: string | null; tanpaAuth?: boolean };

async function minta<T>(jalur: string, opsi: OpsiMinta = {}): Promise<T> {
  const headers = new Headers();
  const token = opsi.tanpaAuth ? null : opsi.token !== undefined ? opsi.token : bacaToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let body: BodyInit | undefined;
  if (opsi.isi !== undefined) {
    if (opsi.isi instanceof FormData) {
      body = opsi.isi;
    } else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(opsi.isi);
    }
  }

  let respons: Response;
  try {
    respons = await fetch(API_URL + jalur, { method: opsi.method ?? "GET", headers, body });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server API. Pastikan backend Cuapi sudah berjalan.", 0);
  }

  const teks = await respons.text();
  let data: unknown = null;
  if (teks) {
    try {
      data = JSON.parse(teks);
    } catch {
      data = null;
    }
  }

  if (!respons.ok) {
    const obj = (data && typeof data === "object" ? data : {}) as {
      pesan?: string | string[];
      message?: string | string[];
      code?: string;
      error?: string;
    };
    const mentah = obj.pesan ?? obj.message ?? obj.error;
    const pesan = Array.isArray(mentah) ? mentah.join(" ") : mentah || `Permintaan gagal (HTTP ${respons.status}).`;
    if (respons.status === 401 && token) {
      simpanToken(null);
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("cuapi:sesi-berakhir"));
    }
    throw new ApiError(pesan, respons.status, obj.code);
  }

  return data as T;
}

function qs(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || v === "all") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export type FilterPeriode = { from?: string; to?: string };
export type FilterKampanye = FilterPeriode & {
  platform?: string;
  accountId?: number | string;
  status?: string;
  search?: string;
};

export const api = {
  auth: {
    register: (body: { name: string; email: string; password: string; companyName: string }) =>
      minta<RegisterResponse>("/auth/register", { method: "POST", isi: body, tanpaAuth: true }),
    verifyOtp: (body: { email: string; code: string }) =>
      minta<AuthResponse>("/auth/verify-otp", { method: "POST", isi: body, tanpaAuth: true }),
    resendOtp: (body: { email: string }) =>
      minta<ResendOtpResponse>("/auth/resend-otp", { method: "POST", isi: body, tanpaAuth: true }),
    login: (body: { email: string; password: string }) =>
      minta<AuthResponse>("/auth/login", { method: "POST", isi: body, tanpaAuth: true }),
    google: (body: { credential: string; companyName?: string }) =>
      minta<AuthResponse>("/auth/google", { method: "POST", isi: body, tanpaAuth: true }),
    me: () => minta<MeResponse>("/auth/me"),
    changePassword: (body: { currentPassword?: string; newPassword: string }) =>
      minta<{ message: string }>("/auth/change-password", { method: "POST", isi: body }),
  },

  profil: {
    foto: (file: string) => minta<{ src: string }>(`/profile/avatar/${encodeURIComponent(file)}`),
    avatar: (isi: FormData | null) =>
      minta<{ avatarUrl: string | null }>("/profile/avatar", { method: isi ? "POST" : "DELETE", isi: isi ?? undefined }),
    update: (body: { name?: string; companyName?: string }) => minta<MeResponse>("/profile", { method: "PUT", isi: body }),
  },

  crm: {
    list: () => minta<CrmData>("/crm/leads"),
    hasil: (periode: FilterPeriode) => minta<HasilCrm[]>(`/crm/campaigns${qs(periode)}`),
    simpan: (isi: FormProspek, id?: number) =>
      minta<Prospek>(id ? `/crm/leads/${id}` : "/crm/leads", { method: id ? "PUT" : "POST", isi }),
    hapus: (id: number) => minta(`/crm/leads/${id}`, { method: "DELETE" }),
    riwayat: (id: number) =>
      minta<{ id: number; author: string; stage: Tahap; note: string; createdAt: string }[]>(`/crm/leads/${id}/events`),
  },
  undangan: {
    list: () => minta<Undangan[]>("/invitations"),
    kirim: (isi: { email: string; roleId: number } | { id: number }) =>
      minta<{ id: number; devLink?: string }>("id" in isi ? `/invitations/${isi.id}/resend` : "/invitations", {
        method: "POST",
        isi: "id" in isi ? undefined : isi,
      }),
    batal: (id: number) => minta(`/invitations/${id}`, { method: "DELETE" }),
    cek: (token: string) =>
      minta<{ email: string; roleName: string; company: string; expiresAt: string }>("/invitations/preview", {
        method: "POST",
        isi: { token },
        tanpaAuth: true,
      }),
    terima: (isi: { name: string; password: string; token: string }) =>
      minta<AuthResponse>("/invitations/accept", { method: "POST", isi, tanpaAuth: true }),
  },
  tim: {
    list: () => minta<TimResponse>("/team"),
    updateStaff: (id: number, body: { name?: string; roleId?: number | null; status?: "active" | "suspended" }) =>
      minta<TimResponse>(`/team/${id}`, { method: "PATCH", isi: body }),
    deleteStaff: (id: number) => minta<TimResponse>(`/team/${id}`, { method: "DELETE" }),
    createRole: (body: { name: string; description?: string; permissions: string[] }) =>
      minta<TimResponse & { message: string; roleId: number }>("/roles", { method: "POST", isi: body }),
    updateRole: (id: number, body: { name?: string; description?: string; permissions?: string[] }) =>
      minta<TimResponse>(`/roles/${id}`, { method: "PATCH", isi: body }),
    deleteRole: (id: number) => minta<TimResponse>(`/roles/${id}`, { method: "DELETE" }),
  },

  akun: {
    list: () => minta<AkunListResponse>("/accounts"),
    create: (body: {
      platform: string;
      name: string;
      externalAccountId: string;
      accessToken?: string;
      refreshToken?: string;
      tokenExpiresAt?: string;
      currency?: string;
      timezone?: string;
    }) => minta<AkunListResponse & { createdId: number }>("/accounts", { method: "POST", isi: body }),
    update: (
      id: number,
      body: {
        name?: string;
        externalAccountId?: string;
        accessToken?: string;
        refreshToken?: string;
        tokenExpiresAt?: string;
        currency?: string;
        timezone?: string;
        status?: "active" | "disconnected";
      },
    ) => minta<AkunListResponse>(`/accounts/${id}`, { method: "PATCH", isi: body }),
    remove: (id: number) => minta<AkunListResponse>(`/accounts/${id}`, { method: "DELETE" }),
    sync: (id: number, body: { from?: string; to?: string } = {}) =>
      minta<SyncAkunResponse>(`/accounts/${id}/sync`, { method: "POST", isi: body }),
    syncAll: () => minta<SyncSemuaResponse>("/accounts/sync-all", { method: "POST", isi: {} }),
  },

  dashboard: {
    summary: (filter: FilterPeriode & { platform?: string }) => minta<RingkasanDashboard>(`/dashboard/summary${qs(filter)}`),
  },

  kampanye: {
    list: (filter: FilterKampanye = {}) => minta<KampanyeListResponse>(`/campaigns${qs(filter)}`),
    detail: (id: number, filter: FilterPeriode = {}) => minta<DetailKampanyeResponse>(`/campaigns/${id}${qs(filter)}`),
    update: (id: number, body: { status?: "ACTIVE" | "PAUSED"; dailyBudget?: number }) =>
      minta<{ message: string; campaign: { id: number; status: string; dailyBudget: number } }>(`/campaigns/${id}`, {
        method: "PATCH",
        isi: body,
      }),
  },

  laporan: {
    list: () => minta<ReportListResponse>("/reports"),
    detail: (id: number) => minta<ReportDetail>(`/reports/${id}`),
    create: (body: { title?: string; periodStart: string; periodEnd: string; platform?: string; type?: string }) =>
      minta<ReportItem>("/reports", { method: "POST", isi: body }),
    remove: (id: number) => minta<ReportListResponse & { message: string }>(`/reports/${id}`, { method: "DELETE" }),
    export: (id: number) => minta<ReportExportResponse>(`/reports/${id}/export`),
  },

  langganan: {
    plans: () => minta<PaketListResponse>("/billing/plans"),
    subscription: () => minta<LanggananResponse>("/billing/subscription"),
    checkout: (body: { plan: "professional" | "enterprise"; cycle: "monthly" | "yearly" }) =>
      minta<CheckoutResponse>("/billing/checkout", { method: "POST", isi: body }),
    simulate: (externalId: string) =>
      minta<LanggananResponse>(`/billing/simulate/${encodeURIComponent(externalId)}`, { method: "POST", isi: {} }),
    cek: (externalId: string) =>
      minta<LanggananResponse>(`/billing/invoices/${encodeURIComponent(externalId)}/refresh`, { method: "POST" }),
    cancel: () => minta<LanggananResponse>("/billing/cancel", { method: "POST", isi: {} }),
  },

  agen: {
    pengaturan: () => minta<PengaturanAgen>("/agent/settings"),
    model: (apiKey?: string) => minta<ModelGemini[]>("/agent/models", { method: "POST", isi: { apiKey } }),
    simpan: (model: string, apiKey?: string) =>
      minta<PengaturanAgen>("/agent/settings", { method: "PUT", isi: { apiKey, model } }),
    hapusKunci: () => minta<PengaturanAgen>("/agent/settings", { method: "DELETE" }),
    tools: () => minta<AlatAgenResponse>("/agent/tools"),
    threads: () => minta<ThreadListResponse>("/agent/threads"),
    createThread: (body: { title?: string } = {}) =>
      minta<{ id: number; title: string; createdAt: string; updatedAt: string }>("/agent/threads", {
        method: "POST",
        isi: body,
      }),
    thread: (id: number) => minta<ThreadDetailResponse>(`/agent/threads/${id}`),
    deleteThread: (id: number) =>
      minta<ThreadListResponse & { message: string }>(`/agent/threads/${id}`, { method: "DELETE" }),
    chat: (body: { threadId?: number; message: string }) =>
      minta<ChatAgenResponse>("/agent/chat", { method: "POST", isi: body }),
    proposals: (status?: string) => minta<UsulanListResponse>(`/agent/proposals${qs({ status })}`),
    approve: (id: number) => minta<SetujuiUsulanResponse>(`/agent/proposals/${id}/approve`, { method: "POST", isi: {} }),
    reject: (id: number, reason?: string) =>
      minta<{ message: string; proposal: UsulanAgen }>(`/agent/proposals/${id}/reject`, {
        method: "POST",
        isi: { reason },
      }),
    audit: () => minta<AuditResponse>("/agent/audit"),
  },
};
