import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { SMTPServer } from "smtp-server";
import { OAuth2Client } from "google-auth-library";

// Hanya SMTP loopback dan API Cuapi dalam memori. Tidak memakai akun layanan eksternal.
const mail = [];
const smtp = new SMTPServer({
  disabledCommands: ["STARTTLS"],
  allowInsecureAuth: true,
  onAuth(auth, session, done) {
    if (auth.username !== process.env.SMTP_USER || auth.password !== process.env.SMTP_PASS)
      return done(new Error("SMTP auth"));
    done(null, { user: auth.username });
  },
  onData(stream, session, done) {
    let message = "";
    stream.on("data", (chunk) => (message += chunk));
    stream.on("end", () => {
      mail.push(message.replace(/=\r?\n/g, ""));
      done();
    });
  },
});
await new Promise((resolve) => smtp.listen(0, "127.0.0.1", resolve));
Object.assign(process.env, {
  NODE_ENV: "test",
  DATABASE_PATH: ":memory:",
  PORT: "0",
  HOST: "127.0.0.1",
  ADS_MODE: "demo",
  SEED_DEMO: "true",
  JWT_SECRET: randomUUID(),
  JWT_EXPIRES_IN: "1h",
  TOKEN_ENCRYPTION_KEY: randomUUID(),
  FRONTEND_URL: "https://cuapi.example",
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: String(smtp.server.address().port),
  SMTP_REQUIRE_TLS: "false",
  SMTP_SECURE: "false",
  SMTP_USER: "cuapi@example.com",
  SMTP_PASS: randomUUID(),
  SMTP_FROM: "Cuapi <cuapi@example.com>",
  XENDIT_SECRET_KEY: randomUUID(),
  XENDIT_DEMO_MODE: "false",
  XENDIT_CALLBACK_TOKEN: randomUUID(),
  GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com",
});
const { bootstrap } = await import("./dist/main.js");
const { DbService } = await import("./dist/db/db.service.js");
const { addMonthsIso } = await import("./dist/common/dates.js");
const app = await bootstrap();
const db = app.get(DbService).raw;
const base = (await app.getUrl()) + "/api";
const local = globalThis.fetch;
const originalVerify = OAuth2Client.prototype.verifyIdToken;
const key = randomUUID(),
  staffKey = randomUUID();
const invoices = new Map();
const flash = "gemini-test-flash",
  pro = "gemini-test-pro";
const chatRequests = [];
const google = { sub: "test-subject", email: "google@example.com", email_verified: true, name: "Nama Google" };
OAuth2Client.prototype.verifyIdToken = async ({ idToken, audience }) => {
  if (audience !== process.env.GOOGLE_CLIENT_ID || idToken !== "test-credential") throw new Error("Invalid token");
  return { getPayload: () => google };
};
globalThis.fetch = async (resource, init) => {
  const { origin, pathname, searchParams } = new URL(resource);
  const headers = new Headers(init.headers);
  const body = init.body ? JSON.parse(init.body) : null;
  if (origin === "https://generativelanguage.googleapis.com") {
    if (pathname === "/v1beta/models") {
      if (![key, staffKey].includes(headers.get("x-goog-api-key")))
        return Response.json({ error: "denied" }, { status: 403 });
      const page2 = searchParams.has("pageToken");
      return Response.json({
        models: (page2 ? [pro] : [flash, "gemini-test-flash-image"]).map((id) => ({
          name: `models/${id}`,
          supportedGenerationMethods: ["generateContent"],
        })),
        nextPageToken: page2 ? undefined : "next",
      });
    }
    if (pathname === "/v1beta/openai/chat/completions") {
      chatRequests.push({ auth: headers.get("authorization"), body });
      if (headers.get("authorization") === `Bearer ${staffKey}`) return Response.json({ error: staffKey }, { status: 429 });
      const message =
        body.messages.at(-1).role === "tool"
          ? { content: "Ringkasan Gemini" }
          : {
              tool_calls: [
                {
                  id: "one",
                  type: "function",
                  function: { name: "get_dashboard_overview", arguments: "{}" },
                  extra_content: { google: { thought_signature: "test" } },
                },
              ],
            };
      return Response.json({ choices: [{ message }] });
    }
  }
  if (origin === "https://api.xendit.co" && pathname.startsWith("/v2/invoices")) {
    const auth = `Basic ${Buffer.from(`${process.env.XENDIT_SECRET_KEY}:`).toString("base64")}`;
    if (headers.get("authorization") !== auth) return new Response(null, { status: 401 });
    if (init.method === "POST" && pathname === "/v2/invoices") {
      const id = randomUUID();
      const invoice = { ...body, id, invoice_url: `https://checkout.example/${id}`, status: "PENDING" };
      invoices.set(id, invoice);
      return Response.json(invoice);
    }
    if (init.method === "GET") return Response.json(invoices.get(pathname.split("/").at(-1)));
  }
  throw new Error("Unexpected external request");
};

async function request(method, path, token, body, status = method === "POST" ? 201 : 200, headers = {}) {
  const res = await local(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  assert.equal(res.status, status, `${method} ${path}: ${res.status} ${result.pesan || ""}`);
  return result;
}
try {
  const email = "uji@example.com";
  const registered = await request("POST", "/auth/register", null, {
    email,
    password: "Rahasia123!",
    name: "Uji SMTP",
    companyName: "Uji",
  });
  assert.equal(registered.devCode, undefined);
  const code = mail[0].match(/Kode verifikasi Cuapi Anda: (\d{6})/)[1];
  const { token: admin } = await request("POST", "/auth/verify-otp", null, { email, code });
  const roleId = (await request("GET", "/team", admin)).roles.find((r) => r.name === "Staf").id;
  const invite = await request("POST", "/invitations", admin, { email: "staff@example.com", roleId });
  assert.equal(invite.devLink, undefined);
  const token = mail[1].match(/https:\/\/cuapi\.example\/undangan#([\w-]{43})/)[1];
  assert.equal((await request("POST", "/invitations/preview", null, { token })).roleName, "Staf");
  console.log("OK SMTP lokal dengan autentikasi: OTP, aktivasi, dan undangan");

  const credential = "test-credential";
  const login = (data, status) => request("POST", "/auth/google", null, { credential, ...data }, status);
  await login({ credential: "invalid" }, 401);
  google.email_verified = false;
  await login({}, 401);
  google.email_verified = true;
  assert.equal((await login({}, 400)).code, "GOOGLE_ONBOARDING_REQUIRED");
  const owner = await login({ companyName: "Workspace Google" });
  assert.ok(owner.user.isTenantAdmin && owner.token);
  assert.equal((await login({})).user.id, owner.user.id);
  google.sub = "different-subject";
  await login({}, 401);
  console.log("OK Google (verifikasi token disimulasikan): pendaftaran, masuk, identitas dan email");

  const demo = async (email) => (await request("POST", "/auth/login", null, { email, password: "DemoCuapi2026!" })).token;
  const first = await demo("admin@cuapi.id"),
    second = await demo("staff@cuapi.id");
  const settings = "/agent/settings";
  const models = await request("POST", "/agent/models", first, { apiKey: key });
  assert.deepEqual(
    models.map((m) => m.id),
    [flash, pro],
  );
  await request("PUT", settings, first, { model: "unknown", apiKey: key }, 400);
  const saved = await request("PUT", settings, first, { model: flash, apiKey: key });
  assert.deepEqual(Object.keys(saved).sort(), ["configured", "model", "updatedAt"]);
  const stored = db.prepare("select encrypted_key from agent_settings").get().encrypted_key;
  assert.ok(stored.startsWith("enc.v1.") && !stored.includes(key));
  for (const other of [second, admin]) assert.equal((await request("GET", settings, other)).configured, false);
  await request("PUT", settings, second, { model: flash, apiKey: staffKey });
  await request("PUT", settings, first, { model: pro });
  await request("PUT", settings, first, { model: flash, apiKey: randomUUID() }, 400);
  assert.equal((await request("GET", "/agent/tools", first)).model, pro);
  const chat = await request("POST", "/agent/chat", first, { message: "Ringkas data" });
  assert.equal(chat.message.content, "Ringkasan Gemini");
  assert.ok(chat.message.trace.some((t) => t.tool === "get_dashboard_overview" && t.status === "ok"));
  assert.equal(chatRequests.length, 2);
  assert.ok(
    chatRequests.every((r) => r.auth === `Bearer ${key}` && r.body.model === pro && !JSON.stringify(r.body).includes(key)),
  );
  assert.equal(chatRequests[1].body.messages.at(-2).tool_calls[0].extra_content.google.thought_signature, "test");
  const limited = await request("POST", "/agent/chat", second, { message: "Analisis" });
  assert.equal(chatRequests.at(-1).body.model, flash);
  assert.ok(limited.message.content.includes("Kuota") && !JSON.stringify(limited).includes(staffKey));
  await request("DELETE", settings, first);
  assert.equal((await request("GET", "/agent/tools", first)).mode, "local");
  assert.equal((await request("GET", settings, second)).configured, true);
  console.log("OK Gemini (simulasi): daftar model, kunci per pengguna, enkripsi, alat, kuota, penghapusan");

  const checkout = async (plan, cycle) => (await request("POST", "/billing/checkout", admin, { plan, cycle })).invoice;
  const invoice = await checkout("professional", "monthly");
  const record = invoices.get(invoice.xenditInvoiceId);
  assert.equal(record.amount, 299000);
  assert.equal(record.currency, "IDR");
  assert.equal(record.customer.email, email);
  assert.ok(record.success_redirect_url.endsWith(`invoice=${invoice.externalId}`));
  const refresh = (inv, who = admin, status) =>
    request("POST", `/billing/invoices/${inv.externalId}/refresh`, who, {}, status);
  await refresh(invoice, owner.token, 404);
  assert.equal((await refresh(invoice)).tenant.plan, "free");
  await request("POST", `/billing/simulate/${invoice.externalId}`, admin, {}, 403);
  const hook = (body, status) =>
    request("POST", "/webhooks/xendit", null, body, status, { "x-callback-token": process.env.XENDIT_CALLBACK_TOKEN });
  const paid = { ...record, status: "PAID", paid_amount: record.amount };
  await hook({ ...paid, paid_amount: 1 }, 400);
  await hook({ ...paid, id: "wrong" }, 400);
  await hook({ ...paid, currency: "USD" }, 400);
  await Promise.all([hook(paid), hook(paid)]);
  assert.equal((await refresh(invoice)).tenant.plan, "professional");
  assert.equal(
    db
      .prepare("SELECT COUNT(*) AS count FROM audit_logs WHERE action='subscription.activated' AND detail LIKE ?")
      .get(`%${invoice.externalId}%`).count,
    1,
  );
  const upgrade = await checkout("enterprise", "yearly");
  assert.equal((await refresh(upgrade)).tenant.plan, "professional");
  invoices.get(upgrade.xenditInvoiceId).status = "SETTLED";
  const result = await refresh(upgrade);
  assert.equal(result.tenant.plan, "enterprise");
  assert.equal(result.tenant.billingCycle, "yearly");
  assert.equal(addMonthsIso("2026-01-31T00:00:00.000Z", 1), "2026-02-28T00:00:00.000Z");
  process.env.NODE_ENV = "production";
  process.env.XENDIT_SECRET_KEY = "";
  assert.equal((await request("GET", "/billing/plans")).demoPayments, false);
  await request("POST", "/billing/checkout", admin, { plan: "professional", cycle: "monthly" }, 503);
  console.log(
    "OK Xendit (simulasi): checkout, validasi webhook, pembayaran sekali, cek langsung, paket tahunan, mode produksi",
  );
} finally {
  globalThis.fetch = local;
  OAuth2Client.prototype.verifyIdToken = originalVerify;
  await app.close();
  await new Promise((resolve) => smtp.close(resolve));
}
