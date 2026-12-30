import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";

@Injectable()
export class EmailService {
  private readonly logger = new Logger("EmailService");
  private transporter: Transporter | null = null;

  constructor() {
    const host = process.env.SMTP_HOST;
    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 30000,
        requireTLS: process.env.SMTP_REQUIRE_TLS !== "false" && process.env.SMTP_SECURE !== "true" && Number(process.env.SMTP_PORT) !== 465,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true" || Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      });
    }
  }

  get configured(): boolean {
    return Boolean(this.transporter);
  }

  async sendInvite(to: string, company: string, role: string, link: string) {
    if (!this.transporter) {
      if (process.env.NODE_ENV === "production")
        throw new ServiceUnavailableException({ pesan: "SMTP belum dikonfigurasi." });
      return { devLink: link };
    }
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER || "Cuapi <no-reply@cuapi.id>",
        to,
        subject: "Undangan bergabung dengan tim di Cuapi",
        text: `Anda diundang oleh ${company} sebagai ${role}. Buat akun di ${link} dalam 24 jam. Abaikan jika tidak mengenali perusahaan ini.`,
        html: `<p>Anda diundang bergabung dengan <strong>${escapeHtml(company)}</strong> sebagai ${escapeHtml(role)}.</p>
        <p><a href="${escapeHtml(link)}">Terima undangan dan buat kata sandi</a></p>
        <p>Tautan berlaku sekali selama 24 jam. Abaikan jika Anda tidak mengenali perusahaan ini.</p>`,
      });
      return {};
    } catch {
      throw new ServiceUnavailableException({ pesan: "Email undangan gagal dikirim. Silakan coba lagi." });
    }
  }

  async sendOtp(to: string, name: string, code: string): Promise<{ sent: boolean }> {
    const subject = "Kode verifikasi akun Cuapi";
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#16202e">
        <div style="background:#0b3b2e;color:#fff;padding:20px 24px;border-radius:12px 12px 0 0">
          <h2 style="margin:0;font-size:20px">Cuapi</h2>
          <p style="margin:4px 0 0;color:#bcd6cb;font-size:13px">Command center iklan multi-platform</p>
        </div>
        <div style="border:1px solid #d9dee5;border-top:0;padding:24px;border-radius:0 0 12px 12px">
          <p>Halo <strong>${escapeHtml(name)}</strong>,</p>
          <p>Gunakan kode berikut untuk memverifikasi email dan mengaktifkan akun Cuapi Anda:</p>
          <p style="font-size:34px;letter-spacing:10px;font-weight:700;color:#0b6b4f;margin:18px 0;text-align:center">${code}</p>
          <p style="color:#4b5768;font-size:14px">Kode berlaku selama <strong>10 menit</strong>. Jika Anda tidak merasa mendaftar di Cuapi, abaikan email ini.</p>
        </div>
      </div>`;
    if (!this.transporter) {
      if (process.env.NODE_ENV === "production")
        throw new ServiceUnavailableException({ pesan: "Pengiriman email belum tersedia." });
      return { sent: false };
    }
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER || "Cuapi <no-reply@cuapi.id>",
        to,
        subject,
        text: `Kode verifikasi Cuapi Anda: ${code}. Berlaku 10 menit. Jangan bagikan kode ini.`,
        html,
      });
      return { sent: true };
    } catch {
      this.logger.error("Pengiriman OTP gagal. Periksa konfigurasi SMTP.");
      throw new ServiceUnavailableException({ pesan: "Email verifikasi gagal dikirim. Silakan kirim ulang kode." });
    }
  }
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] || ch,
  );
}
