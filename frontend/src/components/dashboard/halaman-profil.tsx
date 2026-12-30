"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Check, CreditCard, KeyRound, LogOut, Mail } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { InputSandi } from "@/components/auth/input-sandi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { waktu } from "@/lib/format";
import { KATALOG_IZIN, kelompokkanIzin, labelIzin } from "@/lib/izin";
import { Halaman } from "./halaman";
import { JudulKartu, Kartu } from "./kartu";

const LABEL_PAKET: Record<string, string> = { free: "Gratis", professional: "Profesional", enterprise: "Enterprise" };

import { AvatarAnggota, EditorAvatar } from "./avatar-anggota";

import { NavigasiBagian } from "./navigasi-bagian";
import { PengaturanGemini } from "./pengaturan-gemini";
export function HalamanProfil({ bagian = "profil" }: { bagian?: "profil" | "keamanan" | "akses" | "perusahaan" | "agen" }) {
  const { user, tenant, segarkan, keluar, boleh } = useAuth();
  const klien = useQueryClient();

  const [nama, setNama] = useState(user?.name ?? "");
  const [perusahaan, setPerusahaan] = useState(tenant?.name ?? "");
  const [galatProfil, setGalatProfil] = useState<string | null>(null);

  const [sandiLama, setSandiLama] = useState("");
  const [sandiBaru, setSandiBaru] = useState("");
  const [ulangSandi, setUlangSandi] = useState("");
  const [galatSandi, setGalatSandi] = useState<string | null>(null);

  const simpanProfil = useMutation({
    mutationFn: () =>
      api.profil.update({
        name: nama.trim(),
        companyName: user?.isTenantAdmin ? perusahaan.trim() : undefined,
      }),
    onSuccess: (data) => {
      setNama(data.user.name);
      setPerusahaan(data.tenant.name);
      toast.success("Profil berhasil diperbarui.");
      setGalatProfil(null);
      void segarkan();
      void klien.invalidateQueries({ queryKey: ["ringkasan"] });
      void klien.invalidateQueries({ queryKey: ["tim"] });
    },
    onError: (err) => setGalatProfil(err.message),
  });

  const ubahSandi = useMutation({
    mutationFn: () => api.auth.changePassword({ currentPassword: sandiLama || undefined, newPassword: sandiBaru }),
    onSuccess: (res) => {
      toast.success(res.message || "Kata sandi berhasil diperbarui.");
      setSandiLama("");
      setSandiBaru("");
      setUlangSandi("");
      setGalatSandi(null);
    },
    onError: (err) => setGalatSandi(err.message),
  });

  if (!user) return null;

  const kirimProfil = (e: FormEvent) => {
    e.preventDefault();
    setGalatProfil(null);
    if (!nama.trim()) return setGalatProfil("Nama lengkap wajib diisi.");
    if (user.isTenantAdmin && !perusahaan.trim()) return setGalatProfil("Nama perusahaan wajib diisi.");
    simpanProfil.mutate();
  };

  const kirimSandi = (e: FormEvent) => {
    e.preventDefault();
    setGalatSandi(null);
    if (user.provider !== "google" && !sandiLama) return setGalatSandi("Masukkan kata sandi saat ini.");
    if (sandiBaru.length < 8) return setGalatSandi("Kata sandi baru minimal 8 karakter.");
    if (sandiBaru !== ulangSandi) return setGalatSandi("Konfirmasi kata sandi baru tidak cocok.");
    ubahSandi.mutate();
  };

  const izinPunya = user.isTenantAdmin ? KATALOG_IZIN.map((i) => i.key) : user.permissions;
  const kelompokPunya = kelompokkanIzin(KATALOG_IZIN)
    .map((g) => ({
      group: g.group,
      items: g.items.filter((i) => izinPunya.includes(i.key)),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <Halaman
      judul="Pengaturan akun"
      keterangan={
        {
          profil: "Informasi pribadi Anda.",
          keamanan: "Kata sandi dan sesi masuk.",
          agen: "Atur model Gemini untuk akun Anda.",
          akses: "Peran dan izin Anda.",
          perusahaan: "Detail perusahaan dan langganan.",
        }[bagian]
      }
    >
      <NavigasiBagian grup="profil" />
      <div className="flex w-full max-w-3xl flex-col gap-4">
        {bagian === "agen" && <PengaturanGemini key={user.id} userId={user.id} bolehPakai={boleh("agent:use")} />}
        {bagian === "profil" && (
          <>
            <Kartu className="gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <AvatarAnggota anggota={user} besar />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h2 className="text-lg font-semibold break-words">{user.name}</h2>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 wrap-anywhere text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail aria-hidden="true" className="size-4" />
                      {user.email}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 aria-hidden="true" className="size-4" />
                      {tenant?.name ?? "—"}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Badge variant="netral">{user.isTenantAdmin ? "Admin perusahaan" : user.roleName}</Badge>
                    <Badge variant="netral">
                      {user.provider === "google" ? "Masuk dengan Google" : "Email & kata sandi"}
                    </Badge>
                    <Badge variant={user.status === "active" ? "untung" : "awas"}>
                      {user.status === "active" ? "Akun aktif" : user.status}
                    </Badge>
                  </div>
                </div>
                <p className="text-[13px] text-muted-foreground">Bergabung {waktu(user.createdAt, false)}</p>
              </div>
              <EditorAvatar />
            </Kartu>

            <Kartu className="gap-4">
              <JudulKartu
                judul="Informasi pribadi"
                keterangan="Nama tampil di seluruh dashboard, laporan, dan log aktivitas."
              />
              <form onSubmit={kirimProfil} className="flex flex-col gap-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="profil-nama">Nama lengkap</Label>
                    <Input
                      id="profil-nama"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      autoComplete="name"
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="profil-email">Email</Label>
                    <Input id="profil-email" value={user.email} disabled readOnly />
                    <p className="text-[13px] leading-5 text-muted-foreground">
                      Email dipakai untuk masuk dan tidak dapat diubah dari sini.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="profil-perusahaan">Nama perusahaan</Label>
                  <Input
                    id="profil-perusahaan"
                    value={perusahaan}
                    onChange={(e) => setPerusahaan(e.target.value)}
                    disabled={!user.isTenantAdmin}
                    maxLength={120}
                    required={user.isTenantAdmin}
                  />
                  <p className="text-[13px] leading-5 text-muted-foreground">
                    {user.isTenantAdmin
                      ? "Nama ini tampil di sidebar, laporan, dan invoice. Hanya admin perusahaan yang dapat mengubahnya."
                      : "Hanya admin perusahaan yang dapat mengubah nama perusahaan."}
                  </p>
                </div>
                {galatProfil && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rugi-garis bg-rugi-lembut px-3 py-2 text-sm text-destructive"
                  >
                    {galatProfil}
                  </p>
                )}
                <div>
                  <Button type="submit" disabled={simpanProfil.isPending}>
                    {simpanProfil.isPending ? "Menyimpan…" : "Simpan profil"}
                  </Button>
                </div>
              </form>
            </Kartu>
          </>
        )}
        {bagian === "keamanan" && (
          <>
            {" "}
            <Kartu className="gap-4">
              <JudulKartu
                judul="Ubah kata sandi"
                keterangan={
                  user.provider === "google"
                    ? "Akun Google dapat menambahkan kata sandi agar bisa masuk tanpa Google. Kosongkan kata sandi saat ini bila belum pernah diatur."
                    : "Gunakan minimal 8 karakter. Sesi di perangkat ini tetap aktif setelah perubahan."
                }
              />
              <form onSubmit={kirimSandi} className="flex flex-col gap-4" noValidate>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="sandi-lama">Kata sandi saat ini</Label>
                  <InputSandi
                    id="sandi-lama"
                    autoComplete="current-password"
                    value={sandiLama}
                    onChange={(e) => setSandiLama(e.target.value)}
                    placeholder={
                      user.provider === "google" ? "Kosongkan bila belum punya kata sandi" : "Masukkan kata sandi saat ini"
                    }
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="sandi-baru">Kata sandi baru</Label>
                    <InputSandi
                      id="sandi-baru"
                      autoComplete="new-password"
                      value={sandiBaru}
                      onChange={(e) => setSandiBaru(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      minLength={8}
                      maxLength={100}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="sandi-ulang">Ulangi kata sandi baru</Label>
                    <InputSandi
                      id="sandi-ulang"
                      autoComplete="new-password"
                      value={ulangSandi}
                      onChange={(e) => setUlangSandi(e.target.value)}
                      placeholder="Ketik ulang kata sandi baru"
                      minLength={8}
                      maxLength={100}
                    />
                  </div>
                </div>
                {galatSandi && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rugi-garis bg-rugi-lembut px-3 py-2 text-sm text-destructive"
                  >
                    {galatSandi}
                  </p>
                )}
                <div>
                  <Button type="submit" variant="outline" disabled={ubahSandi.isPending}>
                    <KeyRound aria-hidden="true" />
                    {ubahSandi.isPending ? "Menyimpan…" : "Perbarui kata sandi"}
                  </Button>
                </div>
              </form>
            </Kartu>
            <Kartu className="gap-3">
              <JudulKartu judul="Sesi" keterangan="Keluar dari perangkat ini." />
              <Button
                variant="outline"
                className="w-fit text-destructive hover:bg-rugi-lembut hover:text-destructive"
                onClick={keluar}
              >
                <LogOut aria-hidden="true" />
                Keluar dari akun
              </Button>
            </Kartu>{" "}
          </>
        )}
        {bagian === "akses" && (
          <Kartu className="gap-3.5">
            <JudulKartu judul="Peran & izin Anda" keterangan={`Anda masuk sebagai ${user.roleName}.`} />
            {user.isTenantAdmin ? (
              <p className="rounded-lg bg-accent/60 px-3 py-2.5 text-sm leading-5 text-accent-foreground">
                Admin perusahaan memiliki seluruh izin, termasuk mengelola tim, langganan, dan menyetujui usulan agen.
              </p>
            ) : (
              <p className="text-sm leading-5 text-muted-foreground">
                Izin ditentukan oleh peran yang diberikan admin perusahaan. Perubahan peran berlaku pada permintaan API
                berikutnya.
              </p>
            )}
            {kelompokPunya.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada izin yang diberikan untuk peran Anda.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {kelompokPunya.map((g) => (
                  <div key={g.group} className="flex flex-col gap-1.5">
                    <p className="text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">{g.group}</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {g.items.map((item) => (
                        <li key={item.key}>
                          <Badge
                            variant="netral"
                            className="h-auto max-w-full shrink justify-start py-1 text-left leading-4 font-normal break-words whitespace-normal"
                          >
                            <Check aria-hidden="true" />
                            {labelIzin(item.key)}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            {boleh("team:manage") && (
              <Button asChild variant="outline" size="sm" className="min-h-9 w-fit">
                <Link href="/dashboard/tim/peran">Kelola peran</Link>
              </Button>
            )}
          </Kartu>
        )}
        {bagian === "perusahaan" && tenant && (
          <Kartu className="gap-3">
            <JudulKartu judul="Workspace perusahaan" />
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Perusahaan</dt>
                <dd className="min-w-0 truncate font-semibold">{tenant.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Slug</dt>
                <dd className="font-mono text-[13px]">{tenant.slug}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Paket</dt>
                <dd>
                  <Badge variant={tenant.plan === "free" ? "netral" : "untung"}>
                    {LABEL_PAKET[tenant.plan] ?? tenant.plan}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Status langganan</dt>
                <dd className="font-medium">{tenant.subscriptionStatus}</dd>
              </div>
              {tenant.subscriptionEndsAt && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Berlaku sampai</dt>
                  <dd className="font-medium">{waktu(tenant.subscriptionEndsAt, false)}</dd>
                </div>
              )}
            </dl>
            {boleh("billing:manage") && (
              <Button asChild variant="outline" size="sm" className="min-h-9 w-fit">
                <Link href="/dashboard/langganan">
                  <CreditCard aria-hidden="true" />
                  Kelola langganan
                </Link>
              </Button>
            )}
          </Kartu>
        )}
      </div>
    </Halaman>
  );
}
