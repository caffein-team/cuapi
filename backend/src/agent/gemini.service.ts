import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { decryptSecret, encryptSecret } from "../common/crypto.util";
import { nowIso } from "../common/dates";
import type { AuthUser } from "../common/decorators";
import { DbService } from "../db/db.service";
import { agentSettings } from "../db/schema";

const endpoint = "https://generativelanguage.googleapis.com/v1beta";
type Owner = Pick<AuthUser, "id" | "tenantId">;
type Model = { name?: string; displayName?: string; supportedGenerationMethods?: string[] };
const own = (user: Owner) => and(eq(agentSettings.tenantId, user.tenantId), eq(agentSettings.userId, user.id));

export function geminiError(status: number) {
  if ([400, 401, 403].includes(status))
    return "Google menolak permintaan. Periksa API key, akses model, dan izin Gemini API.";
  if (status === 429) return "Kuota atau batas permintaan Gemini tercapai. Periksa Google AI Studio atau coba lagi nanti.";
  if (status === 404) return "Model tidak tersedia. Muat ulang daftar model di pengaturan Agen AI.";
  return "Gemini tidak dapat dihubungi. Coba lagi nanti.";
}

@Injectable()
export class GeminiService {
  constructor(private readonly store: DbService) {}

  private row(user: Owner) {
    return this.store.db.select().from(agentSettings).where(own(user)).get();
  }

  settings(user: Owner) {
    const row = this.row(user);
    return { configured: !!row, model: row?.model ?? null, updatedAt: row?.updatedAt ?? null };
  }

  config(user: Owner) {
    const row = this.row(user);
    if (!row) return null;
    const apiKey = decryptSecret(row.encryptedKey);
    if (!apiKey)
      throw new BadRequestException({ pesan: "Kunci tidak dapat dibaca. Simpan ulang API key di Profil → Agen AI." });
    return { apiKey, model: row.model, provider: "gemini", baseUrl: `${endpoint}/openai` };
  }

  private key(user: Owner, supplied?: string) {
    const key = supplied === undefined ? this.config(user)?.apiKey : supplied?.trim();
    if (!key || !/^[\x21-\x7e]{16,512}$/.test(key))
      throw new BadRequestException({ pesan: "Masukkan API key Google AI Studio yang lengkap." });
    return key;
  }

  async models(user: Owner, supplied?: string) {
    const apiKey = this.key(user, supplied);
    const models: { id: string; name: string }[] = [];
    const url = new URL(`${endpoint}/models?pageSize=1000`);
    const signal = AbortSignal.timeout(15000);
    do {
      const res = await fetch(url, { headers: { "x-goog-api-key": apiKey }, redirect: "error", signal }).catch(() => null);
      if (!res || res.status >= 500) throw new ServiceUnavailableException({ pesan: geminiError(503) });
      if (!res.ok) throw new BadRequestException({ pesan: geminiError(res.status) });
      const data = (await res.json().catch(() => null)) as { models?: Model[]; nextPageToken?: string } | null;
      for (const item of data?.models ?? []) {
        const id = item.name?.replace(/^models\//, "");
        if (!id || !/^gemini-[\w.-]+$/.test(id) || !item.supportedGenerationMethods?.includes("generateContent")) continue;
        if (
          !/(?:^|-)(flash|pro)(?:-|$)/.test(id) ||
          /image|audio|live|tts|robotics|computer-use|deep-research|embedding/.test(id)
        )
          continue;
        models.push({ id, name: item.displayName || id });
      }
      if (!data?.nextPageToken) break;
      url.searchParams.set("pageToken", data.nextPageToken);
    } while (true);
    if (!models.length)
      throw new BadRequestException({ pesan: "Tidak ada model Gemini Flash atau Pro untuk percakapan pada kunci ini." });
    return models;
  }

  async save(user: Owner, model: string, supplied?: string) {
    if (!process.env.TOKEN_ENCRYPTION_KEY)
      throw new ServiceUnavailableException({ pesan: "Atur TOKEN_ENCRYPTION_KEY di server sebelum menyimpan API key." });
    const apiKey = this.key(user, supplied);
    const models = await this.models(user, apiKey);
    if (!models.some((m) => m.id === model))
      throw new BadRequestException({ pesan: "Pilih model dari daftar Google AI Studio." });
    const values = { model, encryptedKey: encryptSecret(apiKey), updatedAt: nowIso() };
    this.store.db
      .insert(agentSettings)
      .values({ ...values, tenantId: user.tenantId, userId: user.id })
      .onConflictDoUpdate({ target: agentSettings.userId, set: values, setWhere: own(user) })
      .run();
    return this.settings(user);
  }

  clear(user: Owner) {
    this.store.db.delete(agentSettings).where(own(user)).run();
    return this.settings(user);
  }
}
