import { getToken } from "@clerk/nextjs";
import { adaClerk, API_URL } from "@/lib/konfigurasi";
import type { DataAgen, DataImpor, DataIntegrasi, DataProfil, DetailProduk, IdPlatform, JawabanAgen, KampanyeBaru, Keputusan, PerformaIklan, Profil, Ringkasan } from "@/lib/tipe";
import * as tiruan from "./tiruan";

/** Memanggil backend Express dan menyertakan token Clerk kalau login aktif. */
async function minta<T>(jalur: string, opsi: { method?: string; isi?: unknown } = {}): Promise<T> {
  const headers = new Headers();
  const token = adaClerk ? await getToken() : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const berkas = opsi.isi instanceof FormData;
  if (opsi.isi !== undefined && !berkas) headers.set("Content-Type", "application/json");

  const respons = await fetch(API_URL + jalur, {
    method: opsi.method ?? "GET",
    headers,
    body: opsi.isi === undefined ? undefined : berkas ? (opsi.isi as FormData) : JSON.stringify(opsi.isi),
  });
  if (!respons.ok) {
    const galat = (await respons.json().catch(() => null)) as { pesan?: string } | null;
    throw new Error(galat?.pesan ?? "Server tidak bisa dihubungi. Coba lagi sebentar lagi.");
  }
  return respons.json() as Promise<T>;
}

const pakaiTiruan = !API_URL;
const id = encodeURIComponent;

export const api = {
  ringkasan: () => (pakaiTiruan ? tiruan.ringkasan() : minta<Ringkasan>("/ringkasan")),
  iklan: () => (pakaiTiruan ? tiruan.iklan() : minta<PerformaIklan>("/iklan")),
  produk: (produkId: string) =>
    pakaiTiruan ? tiruan.produk(produkId) : minta<DetailProduk>(`/produk/${id(produkId)}`),

  agen: () => (pakaiTiruan ? tiruan.dataAgen() : minta<DataAgen>("/agen")),
  putuskanUsulan: (usulanId: string, keputusan: Keputusan) =>
    pakaiTiruan
      ? tiruan.putuskan(keputusan)
      : minta<DataAgen>(`/usulan/${id(usulanId)}/keputusan`, { method: "POST", isi: { keputusan } }),
  tanyaAgen: (pesan: string) =>
    pakaiTiruan ? tiruan.tanya(pesan) : minta<JawabanAgen>("/agen/pesan", { method: "POST", isi: { pesan } }),

  integrasi: () => (pakaiTiruan ? tiruan.dataIntegrasi() : minta<DataIntegrasi>("/integrasi")),
  hubungkan: (platform: IdPlatform) =>
    pakaiTiruan ? tiruan.hubungkan(platform) : minta<DataIntegrasi>(`/integrasi/${platform}`, { method: "POST" }),
  sinkronkan: (platform: IdPlatform) =>
    pakaiTiruan ? tiruan.sinkronkan(platform) : minta<DataIntegrasi>(`/integrasi/${platform}/sinkron`, { method: "POST" }),
  putuskanPlatform: (platform: IdPlatform) =>
    pakaiTiruan ? tiruan.putuskanPlatform(platform) : minta<DataIntegrasi>(`/integrasi/${platform}`, { method: "DELETE" }),
  pasangIklan: (kampanye: KampanyeBaru) =>
    pakaiTiruan ? tiruan.pasangIklan(kampanye) : minta<DataIntegrasi>("/kampanye", { method: "POST", isi: kampanye }),
  hentikanIklan: (kampanyeId: string) =>
    pakaiTiruan
      ? tiruan.hentikanIklan(kampanyeId)
      : minta<DataIntegrasi>(`/kampanye/${id(kampanyeId)}/hentikan`, { method: "POST" }),

  impor: () => (pakaiTiruan ? tiruan.dataImpor() : minta<DataImpor>("/laporan")),
  unggahLaporan: (berkas: File, marketplace: string) => {
    if (pakaiTiruan) return tiruan.unggahLaporan(berkas, marketplace);
    const isi = new FormData();
    isi.set("berkas", berkas);
    isi.set("marketplace", marketplace);
    return minta<DataImpor>("/laporan", { method: "POST", isi });
  },
  simpanHpp: (produkId: string, hpp: number) =>
    pakaiTiruan ? tiruan.simpanHpp(hpp) : minta<DataImpor>(`/produk/${id(produkId)}/hpp`, { method: "PUT", isi: { hpp } }),

  profil: () => (pakaiTiruan ? tiruan.dataProfil() : minta<DataProfil>("/profil")),
  simpanProfil: (profil: Profil) =>
    pakaiTiruan ? tiruan.simpanProfil(profil) : minta<DataProfil>("/profil", { method: "PUT", isi: profil }),
};
