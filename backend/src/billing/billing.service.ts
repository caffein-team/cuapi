import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { and, desc, eq, ne } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { addMonthsIso, nowIso } from "../common/dates";
import { DbService } from "../db/db.service";
import { auditLogs, invoices, tenants, users } from "../db/schema";

export type PlanId = "free" | "professional" | "enterprise";

export const PLANS = [
  {
    id: "free" as const,
    name: "Gratis",
    tagline: "Untuk mencoba alur kerja Cuapi dengan satu akun.",
    priceMonthly: 0,
    priceYearly: 0,
    limits: { accounts: 1, staff: 1, aiMessages: 20 },
    features: [
      "1 akun iklan",
      "1 anggota tim",
      "Dashboard metrik 3 platform",
      "20 pesan agen AI per bulan",
      "Laporan performa mingguan",
    ],
  },
  {
    id: "professional" as const,
    name: "Profesional",
    tagline: "Untuk tim media buying yang mengelola banyak akun iklan.",
    priceMonthly: 299_000,
    priceYearly: 2_990_000,
    popular: true,
    limits: { accounts: 10, staff: 5, aiMessages: 500 },
    features: [
      "Sampai 10 akun iklan (Meta, Google, TikTok)",
      "Sampai 5 anggota tim dengan peran & izin kustom",
      "500 pesan agen AI per bulan",
      "Laporan performa tanpa batas + ekspor Markdown",
      "Persetujuan aksi agen (human-in-the-loop)",
      "Sinkronisasi data harian",
    ],
  },
  {
    id: "enterprise" as const,
    name: "Enterprise",
    tagline: "Untuk agensi dan perusahaan dengan banyak brand.",
    priceMonthly: 1_299_000,
    priceYearly: 12_990_000,
    limits: { accounts: 50, staff: 25, aiMessages: 5000 },
    features: [
      "Sampai 50 akun iklan",
      "Sampai 25 anggota tim",
      "5.000 pesan agen AI per bulan",
      "Koneksi API live dengan prioritas sinkronisasi",
      "Pendampingan onboarding & migrasi data",
      "Dukungan prioritas",
    ],
  },
] as const;

@Injectable()
export class BillingService {
  constructor(private readonly dbService: DbService) {}

  private get db() {
    return this.dbService.db;
  }

  get demoPayments(): boolean {
    return (
      process.env.NODE_ENV !== "production" && (!process.env.XENDIT_SECRET_KEY || process.env.XENDIT_DEMO_MODE === "true")
    );
  }

  private get configured() {
    return (
      Boolean(process.env.XENDIT_SECRET_KEY && process.env.XENDIT_CALLBACK_TOKEN) && process.env.XENDIT_DEMO_MODE !== "true"
    );
  }

  plans() {
    return {
      plans: PLANS.map((p) => ({ ...p })),
      xenditConfigured: this.configured,
      demoPayments: this.demoPayments,
    };
  }

  private async tenantOf(tenantId: number) {
    const [tenant] = await this.db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1);
    if (!tenant) throw new NotFoundException({ pesan: "Perusahaan tidak ditemukan." });
    return tenant;
  }

  async subscription(tenantId: number) {
    const tenant = await this.tenantOf(tenantId);
    const plan = PLANS.find((p) => p.id === tenant.plan) ?? PLANS[0];
    const invoiceRows = await this.db
      .select()
      .from(invoices)
      .where(eq(invoices.tenantId, tenantId))
      .orderBy(desc(invoices.id))
      .all();
    const count = (table: "accounts" | "staff" | "campaigns") => {
      const sql =
        table === "accounts"
          ? "SELECT COUNT(*) AS n FROM ad_accounts WHERE tenant_id = ?"
          : table === "staff"
            ? "SELECT COUNT(*) AS n FROM users WHERE tenant_id = ?"
            : "SELECT COUNT(*) AS n FROM campaigns WHERE tenant_id = ?";
      return (this.dbService.raw.prepare(sql).get(tenantId) as { n: number }).n;
    };
    return {
      tenant: {
        id: tenant.id,
        name: tenant.name,
        plan: tenant.plan,
        planName: plan.name,
        subscriptionStatus: tenant.subscriptionStatus,
        subscriptionEndsAt: tenant.subscriptionEndsAt,
        billingCycle: tenant.billingCycle,
      },
      currentPlan: plan,
      usage: {
        accounts: { used: count("accounts"), limit: plan.limits.accounts },
        staff: { used: count("staff"), limit: plan.limits.staff },
        campaigns: { used: count("campaigns") },
      },
      invoices: invoiceRows,
      xenditConfigured: this.configured,
      demoPayments: this.demoPayments,
      enforcementEnabled: false,
    };
  }

  async checkout(tenantId: number, userId: number, planId: string, cycle: string) {
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan || plan.id === "free")
      throw new BadRequestException({ pesan: "Pilih paket Profesional atau Enterprise untuk berlangganan." });
    const billingCycle = cycle === "yearly" ? "yearly" : "monthly";
    const tenant = await this.tenantOf(tenantId);
    if (
      tenant.plan === plan.id &&
      tenant.subscriptionStatus === "active" &&
      tenant.subscriptionEndsAt &&
      new Date(tenant.subscriptionEndsAt).getTime() > Date.now()
    ) {
      throw new BadRequestException({ pesan: `Anda sudah berlangganan paket ${plan.name}.` });
    }
    const amount = billingCycle === "yearly" ? plan.priceYearly : plan.priceMonthly;
    const now = nowIso();
    const externalId = `CUAPI-${randomUUID()}`;
    const expiresAt = new Date(Date.now() + 24 * 3_600_000).toISOString();
    let invoiceUrl: string | null = null;
    let xenditInvoiceId: string | null = null;

    if (!this.demoPayments) {
      if (!this.configured)
        throw new ServiceUnavailableException({ pesan: "Periksa kunci, token webhook, dan mode Xendit di server." });
      const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
      const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
      if (process.env.NODE_ENV === "production" && !frontendUrl.startsWith("https://"))
        throw new ServiceUnavailableException({ pesan: "Atur FRONTEND_URL HTTPS untuk pembayaran." });
      const created = await this.createXenditInvoice({
        externalId,
        amount,
        description: `Langganan Cuapi ${plan.name} (${billingCycle === "yearly" ? "tahunan" : "bulanan"})`,
        customerName: user?.name || tenant.name,
        customerEmail: user?.email || "billing@cuapi.id",
        successUrl: `${frontendUrl}/dashboard/langganan?status=success&invoice=${externalId}`,
        failureUrl: `${frontendUrl}/dashboard/langganan?status=failed&invoice=${externalId}`,
      });
      invoiceUrl = created.invoiceUrl;
      xenditInvoiceId = created.id;
    }

    const [created] = await this.db
      .insert(invoices)
      .values({
        tenantId,
        plan: plan.id,
        billingCycle,
        amount,
        status: "pending",
        externalId,
        xenditInvoiceId,
        invoiceUrl,
        expiresAt,
        createdBy: userId,
        createdAt: now,
      })
      .returning()
      .all();
    this.db
      .insert(auditLogs)
      .values({
        tenantId,
        userId,
        action: "billing.checkout_created",
        detail: `Invoice ${externalId} untuk paket ${plan.name} (${billingCycle})`,
        createdAt: now,
      })
      .run();
    return {
      invoice: created,
      demo: this.demoPayments,
      message: this.demoPayments
        ? "Pembayaran Xendit belum dikonfigurasi. Invoice dibuat dalam mode simulasi."
        : "Invoice Xendit berhasil dibuat. Lanjutkan pembayaran melalui tautan invoice.",
    };
  }

  async simulatePay(tenantId: number, userId: number, externalId: string) {
    if (!this.demoPayments)
      throw new ForbiddenException({ pesan: "Simulasi pembayaran dinonaktifkan karena Xendit sudah dikonfigurasi." });
    const [invoice] = await this.db
      .select()
      .from(invoices)
      .where(and(eq(invoices.externalId, externalId), eq(invoices.tenantId, tenantId)))
      .limit(1);
    if (!invoice) throw new NotFoundException({ pesan: "Invoice tidak ditemukan." });
    if (invoice.xenditInvoiceId) throw new ForbiddenException({ pesan: "Invoice Xendit tidak dapat disimulasikan." });
    if (invoice.status === "paid") return this.subscription(tenantId);
    if (invoice.status !== "pending" || (invoice.expiresAt && Date.parse(invoice.expiresAt) <= Date.now()))
      throw new BadRequestException({ pesan: "Invoice sudah tidak berlaku." });
    await this.markPaid(invoice.externalId, "SIMULATED", nowIso());
    return this.subscription(tenantId);
  }

  async cancel(tenantId: number, userId: number) {
    const tenant = await this.tenantOf(tenantId);
    if (tenant.plan === "free") throw new BadRequestException({ pesan: "Paket Anda sudah Gratis." });
    const now = nowIso();
    await this.db
      .update(tenants)
      .set({ plan: "free", subscriptionStatus: "active", subscriptionEndsAt: null, billingCycle: null, updatedAt: now })
      .where(eq(tenants.id, tenantId));
    this.db
      .insert(auditLogs)
      .values({
        tenantId,
        userId,
        action: "subscription.cancelled",
        detail: `Langganan ${tenant.plan} dibatalkan, kembali ke paket Gratis`,
        createdAt: now,
      })
      .run();
    return this.subscription(tenantId);
  }

  async handleXenditWebhook(body: Record<string, unknown>, token?: string) {
    const expected = process.env.XENDIT_CALLBACK_TOKEN;
    if (!expected || token !== expected) throw new UnauthorizedException({ pesan: "Callback token tidak valid." });
    const externalId = typeof body.external_id === "string" ? body.external_id : undefined;
    if (!externalId) throw new BadRequestException({ pesan: "external_id wajib ada." });
    const [invoice] = await this.db.select().from(invoices).where(eq(invoices.externalId, externalId)).limit(1);
    if (!invoice) throw new NotFoundException({ pesan: "Invoice tidak ditemukan." });
    if (invoice.status === "paid") return { received: true };
    await this.applyStatus(invoice, body);
    return { received: true };
  }

  async refreshInvoice(tenantId: number, externalId: string) {
    const invoice = this.db
      .select()
      .from(invoices)
      .where(and(eq(invoices.tenantId, tenantId), eq(invoices.externalId, externalId)))
      .get();
    if (!invoice) throw new NotFoundException({ pesan: "Invoice tidak ditemukan." });
    if (invoice.status === "pending" && invoice.xenditInvoiceId) {
      if (!this.configured) throw new ServiceUnavailableException({ pesan: "Konfigurasi Xendit belum lengkap." });
      const body = await this.xendit(`/${encodeURIComponent(invoice.xenditInvoiceId)}`);
      await this.applyStatus(invoice, body);
    }
    return this.subscription(tenantId);
  }

  private async applyStatus(invoice: typeof invoices.$inferSelect, body: Record<string, unknown>) {
    if (!invoice.xenditInvoiceId || body.id !== invoice.xenditInvoiceId || body.external_id !== invoice.externalId)
      throw new BadRequestException({ pesan: "Identitas invoice Xendit tidak cocok." });
    const status = typeof body.status === "string" ? body.status.toUpperCase() : "";
    if (["PAID", "SETTLED"].includes(status)) {
      if (
        body.currency !== "IDR" ||
        body.amount !== invoice.amount ||
        (body.paid_amount !== undefined && body.paid_amount !== invoice.amount)
      )
        throw new BadRequestException({ pesan: "Nominal atau mata uang invoice Xendit tidak cocok." });
      const method =
        typeof body.payment_method === "string"
          ? body.payment_method
          : typeof body.payment_channel === "string"
            ? body.payment_channel
            : "XENDIT";
      const paidAt = typeof body.paid_at === "string" ? body.paid_at : nowIso();
      await this.markPaid(invoice.externalId, method, paidAt);
    } else if (["EXPIRED", "FAILED"].includes(status)) {
      await this.db
        .update(invoices)
        .set({ status: status === "EXPIRED" ? "expired" : "failed" })
        .where(and(eq(invoices.id, invoice.id), eq(invoices.status, "pending")));
    }
  }

  private async markPaid(externalId: string, method: string, paidAt: string) {
    const [invoice] = await this.db.select().from(invoices).where(eq(invoices.externalId, externalId)).limit(1);
    if (!invoice || invoice.status === "paid") return;
    const tenant = await this.tenantOf(invoice.tenantId);
    const now = nowIso();
    const months = invoice.billingCycle === "yearly" ? 12 : 1;
    const base =
      tenant.plan === invoice.plan && tenant.subscriptionEndsAt && new Date(tenant.subscriptionEndsAt).getTime() > Date.now()
        ? tenant.subscriptionEndsAt
        : now;
    const endsAt = addMonthsIso(base, months);
    this.dbService.raw.transaction(() => {
      const update = this.db
        .update(invoices)
        .set({ status: "paid", paymentMethod: method, paidAt })
        .where(and(eq(invoices.id, invoice.id), ne(invoices.status, "paid")))
        .run();
      if (!update.changes) return;
      this.db
        .update(tenants)
        .set({
          plan: invoice.plan,
          billingCycle: invoice.billingCycle,
          subscriptionStatus: "active",
          subscriptionEndsAt: endsAt,
          updatedAt: now,
        })
        .where(eq(tenants.id, invoice.tenantId))
        .run();
      this.db
        .insert(auditLogs)
        .values({
          tenantId: invoice.tenantId,
          userId: invoice.createdBy,
          action: "subscription.activated",
          detail: `Pembayaran ${externalId} diterima (${method}). Paket ${invoice.plan} aktif sampai ${endsAt.slice(0, 10)}.`,
          createdAt: now,
        })
        .run();
    })();
  }

  private async xendit(path: string, data?: Record<string, unknown>): Promise<Record<string, unknown>> {
    const res = await fetch(`https://api.xendit.co/v2/invoices${path}`, {
      method: data ? "POST" : "GET",
      headers: {
        Authorization: `Basic ${Buffer.from(`${process.env.XENDIT_SECRET_KEY}:`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(20_000),
      redirect: "error",
    }).catch(() => null);
    if (!res?.ok)
      throw new ServiceUnavailableException({
        pesan:
          res && [401, 403].includes(res.status)
            ? "Xendit menolak akses. Periksa kunci dan izin Payment Link."
            : "Permintaan invoice ke Xendit gagal. Periksa konfigurasi atau coba lagi nanti.",
      });
    const json = await res.json().catch(() => null);
    if (!json || typeof json !== "object") throw new ServiceUnavailableException({ pesan: "Respons Xendit tidak valid." });
    return json;
  }

  private async createXenditInvoice(input: {
    externalId: string;
    amount: number;
    description: string;
    customerName: string;
    customerEmail: string;
    successUrl: string;
    failureUrl: string;
  }): Promise<{ id: string; invoiceUrl: string }> {
    const json = await this.xendit("", {
      external_id: input.externalId,
      amount: input.amount,
      currency: "IDR",
      description: input.description,
      customer: { given_names: input.customerName, email: input.customerEmail },
      success_redirect_url: input.successUrl,
      failure_redirect_url: input.failureUrl,
      invoice_duration: 86_400,
      items: [{ name: input.description, quantity: 1, price: input.amount, category: "Subscription" }],
    });
    if (
      typeof json.invoice_url !== "string" ||
      !json.invoice_url.startsWith("https://") ||
      typeof json.id !== "string" ||
      !json.id
    ) {
      throw new ServiceUnavailableException({ pesan: "Tautan invoice Xendit tidak valid." });
    }
    return { id: json.id, invoiceUrl: json.invoice_url };
  }
}
