import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import type { Response } from "express";

/** Menyeragamkan bentuk error API menjadi { pesan, code? }. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger("ApiExceptionFilter");

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === "string") {
        res.status(status).json({ pesan: body });
        return;
      }
      const obj = body as { pesan?: string; message?: string | string[]; code?: string; error?: string };
      const rawMessage = obj.pesan ?? (Array.isArray(obj.message) ? obj.message[0] : obj.message);
      let pesan = rawMessage || obj.error || exception.message || "Permintaan gagal.";
      if (status === HttpStatus.TOO_MANY_REQUESTS) pesan = "Terlalu banyak permintaan. Coba lagi beberapa saat.";
      if (status === HttpStatus.NOT_FOUND && !obj.pesan) pesan = "Endpoint tidak ditemukan.";
      if (status === HttpStatus.FORBIDDEN && !obj.pesan) pesan = "Anda tidak memiliki izin untuk mengakses fitur ini.";
      if (status === HttpStatus.UNAUTHORIZED && !obj.pesan) pesan = "Sesi tidak valid. Silakan masuk kembali.";
      if (status === HttpStatus.PAYLOAD_TOO_LARGE) pesan = "Ukuran data terlalu besar.";
      res.status(status).json({ pesan, code: obj.code });
      return;
    }

    const message = exception instanceof Error ? exception.stack || exception.message : String(exception);
    this.logger.error(message);
    res.status(500).json({ pesan: "Terjadi kesalahan pada server. Silakan coba lagi." });
  }
}
