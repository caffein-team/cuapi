import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const avatarDir=await mkdtemp(join(tmpdir(),'cuapi-test-'));
Object.assign(process.env, {
  AVATAR_DIR:avatarDir,
  NODE_ENV: 'test', PORT: '0', HOST: '127.0.0.1', DATABASE_PATH: ':memory:', SEED_DEMO: 'true',
  JWT_SECRET: randomUUID(), JWT_EXPIRES_IN: '7d', TOKEN_ENCRYPTION_KEY: randomUUID(),
  SMTP_HOST: '', ADS_MODE: 'demo', GOOGLE_CLIENT_ID: '', FRONTEND_URL: 'http://localhost:3000',
  XENDIT_DEMO_MODE: 'true', XENDIT_SECRET_KEY: '', XENDIT_CALLBACK_TOKEN: randomUUID(),
});
const { bootstrap } = await import('./dist/main.js');
const { todayJakarta, addDays } = await import('./dist/common/dates.js');
const today = todayJakarta();
const app = await bootstrap();
const BASE = (await app.getUrl()) + '/api';
let failures = 0;
const log = (...a) => console.log(...a);
function assert(cond, msg) {
  if (cond) log("  OK  ", msg);
  else {
    failures++;
    log("  FAIL", msg);
  }
}
async function req(method, path, { token, body, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...headers, ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, json };
}

function checkHistory({ history, ringkasan }) {
  assert(Object.keys(ringkasan).length === 12 && history.daily.length > 0, '12 metrik dan riwayat tersimpan');
  for (const rows of [history.daily, history.monthly]) {
    assert(rows.every(row => Object.keys(ringkasan).every(k => Number.isFinite(row[k]))), '12 metrik tiap periode');
    assert(rows.reduce((total, row) => total + row.spend, 0) === ringkasan.spend, 'belanja riwayat sesuai ringkasan');
  }
  assert(history.monthly.every(month => {
    const days = history.daily.filter(row => row.date.startsWith(month.date));
    const sum = key => days.reduce((total, row) => total + row[key], 0);
    return days.length && month.spend === sum('spend') &&
      month.valuePerConversion === (sum('conversions') ? Math.round(sum('revenue') / sum('conversions')) : 0) &&
      month.roas === (month.spend ? Math.round(sum('revenue') / month.spend * 100) / 100 : 0);
  }), 'rasio bulanan dihitung dari total harian');
}

async function main() {

  log("== public ==");
  let r = await req("GET", "/billing/plans");
  assert(r.status === 200 && r.json.plans.length === 3, "plans public 3 paket");
  r = await req("GET", "/accounts");
  assert(r.status === 401 && r.json.pesan, "protected endpoint 401 dengan pesan: " + r.json?.pesan);
  r = await req("GET", "/dashboard/summary");
  assert(r.status === 401, "dashboard tanpa token 401");

  log("== login demo ==");
  r = await req("POST", "/auth/login", { body: { email: "admin@cuapi.id", password: "DemoCuapi2026!" } });
  assert(r.status === 201 && r.json.token, "login admin demo");
  const admin = r.json.token;
  r = await req("POST", "/auth/login", { body: { email: "staff@cuapi.id", password: "DemoCuapi2026!" } });
  assert(r.status === 201 && r.json.token, "login staff demo (Media Buyer)");
  const staff = r.json.token;
  r = await req("POST", "/auth/login", { body: { email: "admin@cuapi.id", password: "salah" } });
  assert(r.status === 401 && r.json.pesan === "Email atau kata sandi salah.", "login password salah 401");

  log("== register + OTP ==");
  const email = `tester${Date.now()}@contoh.id`;
  r = await req("POST", "/auth/register", { body: { name: "Tester Baru", email, password: "Rahasia123!", companyName: "PT Uji Coba" } });
  assert(r.status === 201 && r.json.requiresVerification && r.json.devCode?.length === 6, "register membuat tenant pending & devCode: " + r.json?.devCode);
  r = await req('POST', '/auth/resend-otp', {body: {email}});
  const devCode = r.json.devCode;
  assert(r.status === 201 && devCode?.length === 6, 'kirim ulang OTP');
  r = await req("POST", "/auth/login", { body: { email, password: "Rahasia123!" } });
  assert(r.status === 403 && r.json.code === "EMAIL_NOT_VERIFIED", "login diblokir sebelum verifikasi");
  r = await req("POST", "/auth/verify-otp", { body: { email, code: "000000" === devCode ? "111111" : "000000" } });
  assert(r.status === 400 && r.json.code === "OTP_INVALID", "OTP salah ditolak");
  r = await req("POST", "/auth/verify-otp", { body: { email, code: devCode } });
  assert(r.status === 201 && r.json.token, "verifikasi OTP berhasil & dapat token");
  const newbie = r.json.token;
  const newbieUser = r.json.user;
  r = await req('POST', '/auth/verify-otp', { body: { email, code: devCode } });
  assert(r.status === 400 && !r.json.token, 'akun aktif tidak menerima sesi dari OTP lama');

  log("== isolasi tenant ==");
  r = await req("GET", "/campaigns", { token: newbie });
  assert(r.status === 200 && r.json.campaigns.length === 0, "tenant baru tidak melihat kampanye tenant demo");
  r = await req("GET", "/campaigns/1", { token: newbie });
  assert(r.status === 404, "tenant baru tidak bisa akses detail kampanye tenant lain (404)");
  r = await req("GET", "/dashboard/summary", { token: newbie });
  assert(r.status === 200 && r.json.adaData === false, "dashboard tenant baru kosong");

  log("== akun iklan + sync tenant baru (demo) ==");
  r = await req("POST", "/accounts", { token: newbie, body: { platform: "meta", name: "Meta Toko Uji", externalAccountId: "act_999000", accessToken: "rahasia-token", currency: "IDR" } });
  assert(r.status === 201 && r.json.accounts?.length === 1, "tambah akun Meta");
  assert(r.json.accounts?.[0]?.accessTokenMasked?.includes("••") && !r.json.accounts?.[0]?.accessToken, "token terenkripsi & dimasking di respons: " + r.json.accounts?.[0]?.accessTokenMasked);
  const accId = r.json.createdId;
  r = await req("POST", `/accounts/${accId}/sync`, { token: newbie, body: {} });
  assert(r.status === 201 && r.json.result?.metricsCount > 0, "sync akun demo: " + r.json.result?.message);
  r = await req("GET", "/campaigns", { token: newbie });
  assert(r.status === 200 && r.json.campaigns.length === 4, `kampanye demo dibuat (${r.json.campaigns?.length})`);
  r = await req("GET", "/dashboard/summary", { token: newbie });
  assert(r.status === 200 && r.json.adaData === true && r.json.ringkasan?.spend > 0, "dashboard tenant baru terisi setelah sync");
  assert(r.json.platform?.length === 1, "platform breakdown 1 platform");

  log("== dashboard demo admin ==");
  r = await req("GET", `/dashboard/summary?from=${addDays(today, -29)}&to=${today}`, { token: admin });
  assert(r.status === 200 && r.json.ringkasan?.spend > 0, `summary admin: spend=${r.json.ringkasan?.spend} roas=${r.json.ringkasan?.roas}`);
  log("     platform:", JSON.stringify(r.json.platform?.map((p) => ({ p: p.platform, roas: p.roas, share: p.shareSpendPct }))));
  log("     diagnosis:", r.json.diagnosis?.length, "peluang:", r.json.peluang?.length, "perhatian:", r.json.perhatian?.length, "harian:", r.json.harian?.length);
  assert(r.json.harian?.length === 30, "harian 30 titik untuk rentang 30 hari");
  checkHistory(r.json);
  r = await req("GET", "/dashboard/summary?platform=meta", { token: admin });
  checkHistory(r.json);
  assert(r.json.platform?.length === 1 && r.json.platform[0].platform === "meta", "filter platform meta");

  log("== akun & kampanye ==");
  r = await req("GET", "/accounts", { token: admin });
  assert(r.status === 200 && r.json.accounts.length === 3 && r.json.syncLogs.length >= 0, "3 akun demo admin");
  const acc1 = r.json.accounts[0];
  r = await req("POST", `/accounts/${acc1.id}/sync`, { token: admin, body: {} });
  assert(r.status === 201, "sync ulang akun admin (idempotent)");
  r = await req("GET", "/campaigns", { token: admin });
  assert(r.status === 200 && r.json.campaigns.length === 12, "12 kampanye demo");
  const first = r.json.campaigns[0];
  log("     kampanye teratas:", first.name, "spend", first.spend, "roas", first.roas);
  r = await req("GET", `/campaigns/${first.id}`, { token: admin });
  assert(r.status === 200 && r.json.kampanye?.id === first.id && r.json.harian?.length > 0, "detail kampanye + harian");
  checkHistory(r.json);
  r = await req("GET", "/campaigns?platform=tiktok&status=ACTIVE", { token: admin });
  assert(r.json.campaigns.every((c) => c.platform === "tiktok" && c.status === "ACTIVE"), "filter platform+status");

  log("== agen AI (perencana lokal) ==");
  r = await req("GET", "/agent/tools", { token: admin });
  assert(r.status === 200 && r.json.tools.length === 6, "katalog 6 alat, engine=" + r.json.mode);
  r = await req("GET", "/agent/threads", { token: admin });
  assert(r.status === 200 && r.json.threads.length >= 1, "thread seed tampil");
  r = await req("POST", "/agent/chat", { token: admin, body: { message: "Tolong analisis performa iklan 30 hari terakhir dan sarankan tindakan." } });
  assert(r.status === 201 && r.json.threadId && r.json.message?.content?.length > 50, "chat agen menjawab");
  const trace = r.json.message?.trace ?? [];
  log("     trace steps:", trace.map((t) => `${t.type}:${t.title}`).join(" | "));
  assert(trace.some((t) => t.type === "tool" && t.tool === "get_dashboard_overview"), "trace memuat tool call get_dashboard_overview");
  assert(trace.some((t) => t.type === "tool" && t.tool === "diagnose_campaigns"), "trace memuat tool call diagnose_campaigns");
  assert(trace.some((t) => t.type === "proposal"), "trace memuat langkah usulan");
  log("     jawaban:", r.json.message.content.replace(/\n/g, " ").slice(0, 220) + "…");
  const threadId = r.json.threadId;

  r = await req("GET", "/agent/proposals?status=pending", { token: admin });
  assert(r.status === 200 && r.json.counts.pending >= 2, `usulan pending: ${r.json.counts.pending}`);
  const pending = r.json.proposals.filter((p) => p.threadId === threadId);
  log("     usulan baru:", pending.map((p) => `#${p.id} ${p.actionType} -> ${p.title}`).join(" ; "));
  assert(pending.length >= 1, "chat membuat usulan baru");

  // staff (Media Buyer) tidak boleh approve
  r = await req("POST", `/agent/proposals/${pending[0].id}/approve`, { token: staff });
  assert(r.status === 403, "staff tanpa izin agent:approve ditolak 403: " + r.json?.pesan);
  // staff tidak boleh kelola tim
  r = await req("GET", "/team", { token: staff });
  assert(r.status === 403, "staff tanpa team:manage ditolak 403");
  // staff boleh lihat dashboard
  r = await req("GET", "/dashboard/summary", { token: staff });
  assert(r.status === 200, "staff boleh lihat dashboard");

  // admin approve
  const target = pending[0];
  const beforeCamp = await req("GET", `/campaigns/${target.campaignId}`, { token: admin });
  r = await req("POST", `/agent/proposals/${target.id}/approve`, { token: admin });
  assert(r.status === 201 && r.json.proposal?.status === "approved", "approve usulan #" + target.id + ": " + r.json?.message);
  const afterCamp = await req("GET", `/campaigns/${target.campaignId}`, { token: admin });
  if (target.actionType === "pause_campaign") assert(afterCamp.json.kampanye.status === "PAUSED", "kampanye menjadi PAUSED setelah approve");
  if (target.actionType === "update_budget") assert(afterCamp.json.kampanye.dailyBudget === target.payload.newDailyBudget, "anggaran kampanye berubah setelah approve: " + afterCamp.json.kampanye.dailyBudget);
  r = await req("POST", `/agent/proposals/${target.id}/approve`, { token: admin });
  assert(r.status === 400, "approve ulang ditolak (sudah diproses)");
  if (pending[1]) {
    r = await req("POST", `/agent/proposals/${pending[1].id}/reject`, { token: admin, body: { reason: "Belum sesuai prioritas" } });
    assert(r.status === 201 && r.json.proposal?.status === "rejected", "reject usulan #" + pending[1].id);
  }

  // aksi eksplisit
  r = await req("POST", "/agent/chat", { token: admin, body: { message: "Naikkan anggaran Search — Merek Utama menjadi Rp1.000.000" } });
  assert(r.status === 201, "chat aksi eksplisit budget");
  log("     jawaban:", r.json.message.content.replace(/\n/g, " ").slice(0, 240) + "…");
  assert(r.json.proposals?.some((p) => p.actionType === "update_budget" && p.payload?.newDailyBudget === 1000000), "usulan budget Rp1.000.000 dibuat");
  // laporan via agen
  r = await req("POST", "/agent/chat", { token: admin, body: { message: "Buat laporan performa 7 hari terakhir untuk semua platform" } });
  assert(r.status === 201 && r.json.message.trace?.some((t) => t.tool === "generate_report"), "agen membuat laporan");

  // staff tidak boleh akses tim, admin boleh
  r = await req("GET", "/team", { token: admin });
  assert(r.status === 200 && r.json.members.length === 3 && r.json.roles.length === 3, "tim admin: 3 anggota, 3 peran");
  r = await req("GET", "/permissions", { token: admin });
  assert(r.status === 200 && ['team:manage','crm:view','crm:manage'].every(key=>r.json.permissions.some(p=>p.key===key)), "katalog izin tim dan CRM");

  log("== laporan ==");
  r = await req("POST", "/reports", { token: admin, body: { periodStart: addDays(today, -29), periodEnd: today } });
  assert(r.status === 201 && r.json.id, "buat laporan");
  const reportId = r.json.id;
  r = await req("GET", `/reports/${reportId}`, { token: admin });
  assert(r.status === 200 && r.json.content?.sections?.length >= 5, "detail laporan: " + r.json.content?.sections?.length + " bagian");
  r = await req("GET", `/reports/${reportId}/export`, { token: admin });
  assert(r.status === 200 && r.json.markdown?.startsWith("# "), "ekspor markdown");
  r = await req("GET", "/reports", { token: admin });
  assert(r.status === 200 && r.json.reports.length >= 2, "daftar laporan");
  r = await req("GET", `/reports/${reportId}`, { token: newbie });
  assert(r.status === 404, "laporan tenant lain 404");

  log("== langganan ==");
  r = await req("GET", "/billing/subscription", { token: admin });
  assert(r.status === 200 && r.json.currentPlan?.id === "professional" && r.json.invoices.length >= 1, "langganan admin profesional + invoice");
  assert(r.json.usage?.accounts?.used === 3, "usage akun: " + JSON.stringify(r.json.usage));
  r = await req("POST", "/billing/checkout", { token: admin, body: { plan: "professional", cycle: "monthly" } });
  assert(r.status === 400, "checkout paket yang sama ditolak");
  r = await req("GET", "/billing/subscription", { token: newbie });
  assert(r.status === 200 && r.json.currentPlan?.id === "free", "tenant baru paket gratis");
  r = await req("POST", "/billing/checkout", { token: newbie, body: { plan: "professional", cycle: "monthly" } });
  assert(r.status === 201 && r.json.invoice?.status === "pending" && r.json.demo === true, "checkout simulasi membuat invoice");
  const ext = r.json.invoice.externalId;
  r = await req("POST", `/billing/simulate/${ext}`, { token: newbie });
  assert(r.status === 201 && r.json.tenant?.plan === "professional" && r.json.tenant?.subscriptionStatus === "active", "simulasi bayar mengaktifkan paket");
  r = await req("GET", `/reports`, { token: staff });
  assert(r.status === 200, "staff (Media Buyer) boleh lihat laporan");
  r = await req("POST", "/reports", { token: staff, body: { periodStart: addDays(today, -6), periodEnd: today } });
  assert(r.status === 201, "staff Media Buyer boleh buat laporan");
  // staf baru dengan peran kustom minim
  r = await req("POST", "/roles", { token: admin, body: { name: "Viewer", description: "Hanya lihat dashboard", permissions: ["dashboard:view"] } });
  assert(r.status === 201 && r.json.roleId, "buat peran kustom Viewer");
  const viewerRoleId = r.json.roleId;
  const staffEmail = `viewer${Date.now()}@cuapi.id`;
  const invite={email:staffEmail,roleId:viewerRoleId};
  assert((await req('POST','/invitations',{token:newbie,body:invite})).status===400,'peran dari tenant lain ditolak');
  assert((await req('POST','/invitations',{token:staff,body:invite})).status===403,'staf tidak boleh mengundang');
  const sent=(await req('POST','/invitations',{token:admin,body:invite})).json;
  assert(sent.id && sent.devLink,'tautan undangan lokal');
  const key=sent.devLink.split('#')[1];
  const preview=token=>req('POST','/invitations/preview',{body:{token}});
  assert((await preview(key)).json.roleName==='Viewer','pratinjau peran');
  assert((await req('POST','/invitations',{token:admin,body:invite})).status===409,'tolak undangan ganda');
  const { DbService }=await import('./dist/db/db.service.js');
  app.get(DbService).raw.prepare('UPDATE team_invites SET expires_at=? WHERE id=?').run('2000-01-01T00:00:00.000Z',sent.id);
  assert((await preview(key)).status===400,'undangan kedaluwarsa ditolak');
  assert((await req('DELETE',`/invitations/${sent.id}`,{token:newbie})).status===404,'undangan terisolasi');
  const renewed=(await req('POST',`/invitations/${sent.id}/resend`,{token:admin})).json;
  assert(renewed.devLink!==sent.devLink && (await preview(key)).status===400,'tautan lama tidak berlaku setelah kirim ulang');
  const accept={name:'Si Viewer',password:'Rahasia123!',token:renewed.devLink.split('#')[1]};
  r=await req('POST','/invitations/accept',{body:accept});
  assert(r.json.user?.roleName==='Viewer' && !r.json.user.isTenantAdmin && r.json.token,'terima undangan sebagai staf');
  const memberId=r.json.user.id;
  assert((await req('POST','/invitations/accept',{body:accept})).status===400,'undangan sekali pakai');
  const cancelled=(await req('POST','/invitations',{token:admin,body:{...invite,email:'cancel@example.com'}})).json;
  await req('DELETE',`/invitations/${cancelled.id}`,{token:admin});
  assert((await preview(cancelled.devLink.split('#')[1])).status===400,'undangan dibatalkan');
  r = await req("POST", "/auth/login", { body: { email: staffEmail, password: "Rahasia123!" } });
  const viewer = r.json.token;
  log('== avatar ==');
  async function upload(bytes){
    const form=new FormData();
    form.set('avatar',new Blob([bytes],{type:'image/png'}),'foto.png');
    return fetch(BASE+'/profile/avatar',{method:'POST',headers:{Authorization:`Bearer ${viewer}`},body:form});
  }
  assert((await upload('tidak valid')).status===400,'tolak berkas avatar non-gambar');
  const avatar=await (await upload(await sharp({create:{width:64,height:64,channels:3,background:'green'}}).png().toBuffer())).json();
  const avatarPath='/profile/avatar/'+avatar.avatarUrl;
  assert(avatar.avatarUrl && (await req('GET',avatarPath,{token:admin})).json.src?.startsWith('data:image/webp;'),'avatar WebP terlihat oleh pengelola tim');
  assert((await req('GET',avatarPath,{token:newbie})).status===404,'avatar terisolasi');
  await req('DELETE','/profile/avatar',{token:viewer});
  assert((await req('GET',avatarPath,{token:viewer})).status===404,'avatar dihapus');
  log('== CRM ==');
  const lead={name:'Contoh',email:'prospek@example.com',phone:'',stage:'qualified',campaignId:first.id,ownerId:memberId,amount:350000,acquired:today,followUp:today,note:'Demo produk'};
  assert((await req('GET','/crm/leads',{token:viewer})).status===403,'izin CRM diperlukan');
  assert((await req('POST','/crm/leads',{token:newbie,body:lead})).status===400,'kampanye lintas tenant ditolak');
  assert((await req('POST','/crm/leads',{token:admin,body:{...lead,ownerId:newbieUser.id}})).status===400,'penanggung jawab lintas tenant ditolak');
  const baseline=(await req('GET','/crm/campaigns',{token:admin})).json.find(c=>c.id===first.id);
  const created=(await req('POST','/crm/leads',{token:admin,body:lead})).json;
  const pathLead=`/crm/leads/${created.id}`;
  assert(created.followUp===today,'prospek dan jadwal tersimpan');
  assert((await req('GET',pathLead+'/events',{token:newbie})).status===404,'riwayat CRM terisolasi');
  assert((await req('PUT',pathLead,{token:admin,body:{...lead,stage:'won'}})).json.followUp===null,'tindak lanjut selesai setelah penjualan');
  assert((await req('GET',pathLead+'/events',{token:admin})).json.length===2,'riwayat aktivitas');
  const stats=(await req('GET','/crm/campaigns',{token:admin})).json.find(c=>c.id===first.id);
  assert(stats.spend>0 && stats.count===baseline.count+1 && stats.won===baseline.won+1 && stats.revenue===baseline.revenue+lead.amount,'atribusi belanja dan penjualan');
  assert((await req('DELETE',pathLead,{token:newbie})).status===404,'hapus lintas tenant ditolak');
  assert((await req('DELETE',pathLead,{token:admin})).status===200,'hapus prospek');
  r = await req("GET", "/dashboard/summary", { token: viewer });
  assert(r.status === 200, "viewer boleh dashboard");
  r = await req("GET", "/accounts", { token: viewer });
  assert(r.status === 403, "viewer ditolak di akun (tanpa accounts:view)");
  r = await req("GET", "/agent/threads", { token: viewer });
  assert(r.status === 403, "viewer ditolak di agen (tanpa agent:use)");
  r = await req('PUT', '/agent/settings', {token: viewer, body: {model: 'gemini-test-flash'}});
  assert(r.status === 403, 'viewer tidak dapat mengatur model tanpa agent:use');
  r = await req('PATCH', `/roles/${viewerRoleId}`, {token: admin, body: {permissions: ['dashboard:view', 'agent:use', 'campaigns:view']}});
  assert(r.status === 200, 'ubah izin peran');
  r = await req('POST', '/agent/chat', {token: viewer, body: {message: 'Buat laporan performa 30 hari terakhir'}});
  assert(r.json.message?.trace?.some(t => t.tool === 'generate_report' && t.status === 'error' && t.result.includes('reports:manage')), 'agen mengikuti izin pembuatan laporan');
  r = await req('PATCH', `/team/${memberId}`, {token: admin, body: {status: 'suspended'}});
  assert(r.status === 200, 'tangguhkan staf');
  r = await req('DELETE', `/team/${memberId}`, {token: admin});
  assert(r.status === 200, 'hapus staf');
  r = await req('DELETE', `/roles/${viewerRoleId}`, {token: admin});
  assert(r.status === 200, 'hapus peran');

  log("== billing webhook ==");
  r = await req("POST", "/webhooks/xendit", { body: { external_id: ext, status: "PAID", payment_method: "VA_BCA" } });
  assert(r.status === 401, "webhook tanpa token ditolak");
  r = await req("POST", "/webhooks/xendit", { headers: { 'x-callback-token': process.env.XENDIT_CALLBACK_TOKEN }, body: { external_id: ext, status: "PAID" } });
  assert(r.status === 201 && r.json.received === true, "webhook xendit (idempotent) diterima");
  r = await req('POST', '/billing/cancel', {token: newbie});
  assert(r.status === 201 && r.json.tenant?.plan === 'free', 'batalkan langganan');

  log("== profile ==");
  r = await req("PUT", "/profile", { token: newbie, body: { name: "Tester Diperbarui", companyName: "PT Uji Coba Baru" } });
  assert(r.status === 200 && r.json.user?.name === "Tester Diperbarui" && r.json.tenant?.name === "PT Uji Coba Baru", "update profil & nama perusahaan");

  log(failures ? `\nSELESAI: ${failures} GAGAL` : "\nSELESAI: SEMUA TES LULUS");
  process.exitCode = failures ? 1 : 0;
}
await main().catch((e) => {
  console.error("TES ERROR:", e);
  process.exitCode = 1;
}).finally(async () => {await app.close();await rm(avatarDir,{recursive:true,force:true});});
