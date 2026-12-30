import { integer, sqliteTable, text, uniqueIndex, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const tenants = sqliteTable("tenants", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("free"),
  subscriptionStatus: text("subscription_status").notNull().default("active"),
  subscriptionEndsAt: text("subscription_ends_at"),
  billingCycle: text("billing_cycle").default("monthly"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const roles = sqliteTable(
  "roles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    permissions: text("permissions").notNull().default("[]"),
    isSystem: integer("is_system", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at").notNull(),
  },
  (t) => [uniqueIndex("roles_tenant_name_uq").on(t.tenantId, t.name)],
);

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id").references(() => tenants.id, { onDelete: "cascade" }),
    roleId: integer("role_id").references(() => roles.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash"),
    provider: text("provider").notNull().default("local"),
    googleId: text("google_id"),
    avatarUrl: text("avatar_url"),
    isTenantAdmin: integer("is_tenant_admin", { mode: "boolean" }).notNull().default(false),
    status: text("status").notNull().default("pending"),
    emailVerifiedAt: text("email_verified_at"),
    lastLoginAt: text("last_login_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("users_tenant_idx").on(t.tenantId)],
);

export const agentSettings = sqliteTable("agent_settings", {
  userId: integer("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  tenantId: integer("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  encryptedKey: text("encrypted_key").notNull(),
  model: text("model").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const emailOtps = sqliteTable(
  "email_otps",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose").notNull().default("verify_email"),
    codeHash: text("code_hash").notNull(),
    expiresAt: text("expires_at").notNull(),
    usedAt: text("used_at"),
    attempts: integer("attempts").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("email_otps_user_idx").on(t.userId)],
);

export const adAccounts = sqliteTable(
  "ad_accounts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(),
    name: text("name").notNull(),
    externalAccountId: text("external_account_id").notNull(),
    accessTokenEnc: text("access_token_enc"),
    refreshTokenEnc: text("refresh_token_enc"),
    tokenExpiresAt: text("token_expires_at"),
    currency: text("currency").notNull().default("IDR"),
    timezone: text("timezone").notNull().default("Asia/Jakarta"),
    status: text("status").notNull().default("active"),
    source: text("source").notNull().default("demo"),
    lastSyncedAt: text("last_synced_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("ad_accounts_tenant_idx").on(t.tenantId)],
);

export const campaigns = sqliteTable(
  "campaigns",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    adAccountId: integer("ad_account_id")
      .notNull()
      .references(() => adAccounts.id, { onDelete: "cascade" }),
    externalCampaignId: text("external_campaign_id").notNull(),
    name: text("name").notNull(),
    objective: text("objective").notNull().default("CONVERSIONS"),
    status: text("status").notNull().default("ACTIVE"),
    dailyBudget: integer("daily_budget").notNull().default(0),
    startDate: text("start_date"),
    endDate: text("end_date"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("campaigns_account_external_uq").on(t.adAccountId, t.externalCampaignId),
    index("campaigns_tenant_idx").on(t.tenantId),
  ],
);

export const invites = sqliteTable(
  "team_invites",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    roleId: integer("role_id").references(() => roles.id, { onDelete: "set null" }),
    roleName: text("role_name").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    status: text("status").notNull().default("pending"),
    sentAt: text("sent_at").notNull(),
    expiresAt: text("expires_at").notNull(),
  },
  (t) => [
    uniqueIndex("invites_pending")
      .on(t.tenantId, t.email)
      .where(sql`${t.status} = 'pending'`),
  ],
);

export const leads = sqliteTable(
  "leads",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    campaignId: integer("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    ownerId: integer("owner_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    stage: text("stage").notNull(),
    amount: integer("amount").notNull(),
    followUp: text("follow_up"),
    acquired: text("acquired").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("leads_tenant_date").on(t.tenantId, t.acquired)],
);

export const leadEvents = sqliteTable(
  "lead_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    author: text("author").notNull(),
    stage: text("stage").notNull(),
    note: text("note").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("events_lead").on(t.leadId)],
);

export const metricsDaily = sqliteTable(
  "metrics_daily",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    adAccountId: integer("ad_account_id")
      .notNull()
      .references(() => adAccounts.id, { onDelete: "cascade" }),
    campaignId: integer("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(),
    date: text("date").notNull(),
    impressions: integer("impressions").notNull().default(0),
    clicks: integer("clicks").notNull().default(0),
    spend: integer("spend").notNull().default(0),
    conversions: integer("conversions").notNull().default(0),
    conversionValue: integer("conversion_value").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (t) => [
    uniqueIndex("metrics_campaign_date_uq").on(t.campaignId, t.date),
    index("metrics_tenant_date_idx").on(t.tenantId, t.date),
  ],
);

export const syncLogs = sqliteTable(
  "sync_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    adAccountId: integer("ad_account_id")
      .notNull()
      .references(() => adAccounts.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    source: text("source").notNull().default("demo"),
    message: text("message").notNull().default(""),
    campaignsCount: integer("campaigns_count").notNull().default(0),
    metricsCount: integer("metrics_count").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("sync_logs_tenant_idx").on(t.tenantId)],
);

export const agentThreads = sqliteTable(
  "agent_threads",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    title: text("title").notNull().default("Percakapan baru"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("agent_threads_tenant_idx").on(t.tenantId)],
);

export const agentMessages = sqliteTable(
  "agent_messages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    threadId: integer("thread_id")
      .notNull()
      .references(() => agentThreads.id, { onDelete: "cascade" }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    trace: text("trace"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("agent_messages_thread_idx").on(t.threadId)],
);

export const agentProposals = sqliteTable(
  "agent_proposals",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    threadId: integer("thread_id").references(() => agentThreads.id, { onDelete: "set null" }),
    campaignId: integer("campaign_id").references(() => campaigns.id, { onDelete: "cascade" }),
    actionType: text("action_type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    payload: text("payload").notNull().default("{}"),
    rationale: text("rationale").notNull().default(""),
    risk: text("risk").notNull().default(""),
    status: text("status").notNull().default("pending"),
    createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
    decidedBy: integer("decided_by").references(() => users.id, { onDelete: "set null" }),
    decidedAt: text("decided_at"),
    executedAt: text("executed_at"),
    result: text("result"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("agent_proposals_tenant_idx").on(t.tenantId, t.status)],
);

export const reports = sqliteTable(
  "reports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: text("type").notNull().default("performance"),
    platform: text("platform"),
    periodStart: text("period_start").notNull(),
    periodEnd: text("period_end").notNull(),
    summary: text("summary").notNull().default(""),
    content: text("content").notNull().default("{}"),
    status: text("status").notNull().default("final"),
    createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("reports_tenant_idx").on(t.tenantId)],
);

export const invoices = sqliteTable(
  "invoices",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    plan: text("plan").notNull(),
    billingCycle: text("billing_cycle").notNull().default("monthly"),
    amount: integer("amount").notNull(),
    status: text("status").notNull().default("pending"),
    externalId: text("external_id").notNull().unique(),
    xenditInvoiceId: text("xendit_invoice_id"),
    invoiceUrl: text("invoice_url"),
    paymentMethod: text("payment_method"),
    paidAt: text("paid_at"),
    expiresAt: text("expires_at"),
    createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("invoices_tenant_idx").on(t.tenantId)],
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    detail: text("detail").notNull().default(""),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("audit_logs_tenant_idx").on(t.tenantId)],
);

export type Tenant = typeof tenants.$inferSelect;
export type User = typeof users.$inferSelect;
export type Role = typeof roles.$inferSelect;
export type AdAccount = typeof adAccounts.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type AgentProposal = typeof agentProposals.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
