"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DataTable, type Kolom } from "@/components/bersama/tabel";
import Link from "next/link";
import { AvatarAnggota } from "./avatar-anggota";
import { DaftarUndangan } from "./daftar-undangan";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectItem } from "@/components/ui/select";
import { api } from "@/lib/api/klien";
import { useTim } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";
import { waktuRelatif } from "@/lib/format";
import { KATALOG_IZIN, kelompokkanIzin, labelIzin } from "@/lib/izin";
import type { AnggotaTim, Peran, PermissionInfo } from "@/lib/tipe";
import { Halaman } from "./halaman";
import { GagalMuat, Kartu, Memuat } from "./kartu";
import { BadgeStatusAnggota } from "./platform";
import { TanpaIzin } from "./tanpa-izin";

type FormPeran = { mode: "buat" } | { mode: "ubah"; peran: Peran };

import { NavigasiBagian } from "./navigasi-bagian";
export function HalamanTim({ peranSaja = false, undangan = false }: { peranSaja?: boolean; undangan?: boolean }) {
  const { user, boleh } = useAuth();
  const klien = useQueryClient();
  const bolehKelola = boleh("team:manage");
  const kueri = useTim();

  const [dialogAnggota, setDialogAnggota] = useState(false);
  const [tautan, setTautan] = useState("");
  const [emailAnggota, setEmailAnggota] = useState("");
  const [roleAnggota, setRoleAnggota] = useState("");
  const [galatAnggota, setGalatAnggota] = useState<string | null>(null);

  const [dialogPeran, setDialogPeran] = useState<FormPeran | null>(null);
  const [namaPeran, setNamaPeran] = useState("");
  const [deskripsiPeran, setDeskripsiPeran] = useState("");
  const [izinPeran, setIzinPeran] = useState<string[]>([]);
  const [galatPeran, setGalatPeran] = useState<string | null>(null);

  const [akanDihapus, setAkanDihapus] = useState<
    { jenis: "anggota"; data: AnggotaTim } | { jenis: "peran"; data: Peran } | null
  >(null);

  const segarkan = () => {
    void klien.invalidateQueries({ queryKey: ["tim"] });
    void klien.invalidateQueries({ queryKey: ["crm"] });
    void klien.invalidateQueries({ queryKey: ["langganan"] });
  };

  const buatAnggota = useMutation({
    mutationFn: (id?: number) =>
      api.undangan.kirim(id ? { id } : { email: emailAnggota.trim(), roleId: Number(roleAnggota) }),
    onSuccess: (res) => {
      if (res.devLink) setTautan(res.devLink);
      else toast.success("Email undangan dikirim.");
      setDialogAnggota(false);
      segarkan();
    },
    onError: (err, id) => {
      if (id) toast.error(err.message);
      else setGalatAnggota(err.message);
    },
  });

  const ubahAnggota = useMutation({
    mutationFn: (v: { id: number; data: { roleId?: number | null; status?: "active" | "suspended" } }) =>
      api.tim.updateStaff(v.id, v.data),
    onSuccess: () => {
      toast.success("Anggota tim diperbarui.");
      segarkan();
    },
    onError: (err) => toast.error(err.message),
  });

  const hapusAnggota = useMutation({
    mutationFn: (id: number) => api.tim.deleteStaff(id),
    onSuccess: () => {
      toast.success("Anggota tim dihapus.");
      setAkanDihapus(null);
      segarkan();
    },
    onError: (err) => toast.error(err.message),
  });

  const buatPeran = useMutation({
    mutationFn: () =>
      api.tim.createRole({
        name: namaPeran.trim(),
        description: deskripsiPeran.trim() || undefined,
        permissions: izinPeran,
      }),
    onSuccess: (res) => {
      toast.success(res.message || "Peran berhasil dibuat.");
      setDialogPeran(null);
      segarkan();
    },
    onError: (err) => setGalatPeran(err.message),
  });

  const ubahPeran = useMutation({
    mutationFn: (v: { id: number; data: { name: string; description?: string; permissions: string[] } }) =>
      api.tim.updateRole(v.id, v.data),
    onSuccess: () => {
      toast.success("Peran berhasil diperbarui.");
      setDialogPeran(null);
      segarkan();
    },
    onError: (err) => setGalatPeran(err.message),
  });

  const hapusPeran = useMutation({
    mutationFn: (id: number) => api.tim.deleteRole(id),
    onSuccess: () => {
      toast.success("Peran dihapus.");
      setAkanDihapus(null);
      segarkan();
    },
    onError: (err) => {
      toast.error(err.message);
      setAkanDihapus(null);
    },
  });

  if (!bolehKelola) {
    return (
      <Halaman judul="Tim & Peran" keterangan="Kelola anggota tim dan atur izin setiap peran di perusahaan Anda.">
        <TanpaIzin izin="team:manage" />
      </Halaman>
    );
  }

  const data = kueri.data;
  const katalog: PermissionInfo[] = data?.permissionCatalog?.length ? data.permissionCatalog : KATALOG_IZIN;
  const kelompok = kelompokkanIzin(katalog);

  const pilihanPeran = data?.roles.filter((r) => !r.isSystem) ?? [];
  const bukaUndang = () => {
    setEmailAnggota("");
    setRoleAnggota("");
    setGalatAnggota(null);
    setDialogAnggota(true);
  };

  const kirimAnggota = (e: FormEvent) => {
    e.preventDefault();
    setGalatAnggota(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAnggota.trim())) return setGalatAnggota("Format email tidak valid.");
    if (!roleAnggota) return setGalatAnggota("Pilih peran anggota.");
    buatAnggota.mutate(undefined);
  };

  const bukaPeran = (peran?: Peran) => {
    setNamaPeran(peran?.name ?? "");
    setDeskripsiPeran(peran?.description ?? "");
    setIzinPeran(peran ? [...peran.permissions] : ["dashboard:view", "campaigns:view"]);
    setGalatPeran(null);
    setDialogPeran(peran ? { mode: "ubah", peran } : { mode: "buat" });
  };

  const alihkanIzin = (kunci: string) => {
    setIzinPeran((kini) => (kini.includes(kunci) ? kini.filter((k) => k !== kunci) : [...kini, kunci]));
  };

  const alihkanGrup = (keys: string[]) => {
    setIzinPeran((kini) => {
      const semuaAda = keys.every((k) => kini.includes(k));
      if (semuaAda) return kini.filter((k) => !keys.includes(k));
      return [...new Set([...kini, ...keys])];
    });
  };

  const kirimPeran = (e: FormEvent) => {
    e.preventDefault();
    setGalatPeran(null);
    if (!namaPeran.trim()) return setGalatPeran("Nama peran wajib diisi.");
    if (izinPeran.length === 0) return setGalatPeran("Pilih minimal satu izin untuk peran ini.");
    if (izinPeran.includes("crm:manage") && !izinPeran.includes("crm:view")) {
      return setGalatPeran("Untuk mengelola prospek, aktifkan juga izin melihat prospek CRM.");
    }
    if (!dialogPeran) return;
    if (dialogPeran.mode === "buat") {
      buatPeran.mutate();
    } else {
      ubahPeran.mutate({
        id: dialogPeran.peran.id,
        data: { name: namaPeran.trim(), description: deskripsiPeran.trim(), permissions: izinPeran },
      });
    }
  };
  const status = (m: AnggotaTim) =>
    m.status === "active" ? "Aktif" : m.status === "pending" ? "Menunggu verifikasi" : "Ditangguhkan";
  const peran = (m: AnggotaTim) => m.roleName || "Tanpa peran";
  const jenis = (r: Peran) => (r.isSystem ? "Sistem" : "Kustom");
  const bisaHapus = (r: Peran) => !r.isSystem && r.memberCount === 0;
  const kolomPeran: Kolom<Peran>[] = [
    {
      judul: "Nama peran",
      nilai: (r) => r.name,
      isi: (r) => (
        <div>
          <div className="font-medium">{r.name}</div>
          <div className="text-xs text-muted-foreground">{r.description}</div>
        </div>
      ),
    },
    { judul: "Jenis", nilai: jenis, isi: (r) => <Badge variant="secondary">{jenis(r)}</Badge> },
    { judul: "Jumlah anggota", nilai: (r) => r.memberCount, isi: (r) => r.memberCount },
    {
      judul: "Izin",
      nilai: (r) => r.permissions.length,
      isi: (r) => (
        <details>
          <summary className="whitespace-nowrap text-primary">{r.permissions.length} izin</summary>
          <ul className="mt-1 min-w-36 text-xs text-muted-foreground">
            {r.permissions.map((k) => (
              <li key={k}>{labelIzin(k)}</li>
            ))}
          </ul>
        </details>
      ),
    },
    {
      judul: "Aksi",
      kanan: true,
      isi: (r) =>
        r.isSystem ? (
          "Dikunci"
        ) : (
          <span className="inline-flex gap-1">
            <Button size="icon-sm" variant="ghost" aria-label={"Ubah " + r.name} onClick={() => bukaPeran(r)}>
              <Pencil />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={"Hapus " + r.name}
              disabled={!bisaHapus(r)}
              onClick={() => setAkanDihapus({ jenis: "peran", data: r })}
            >
              <Trash2 className="text-destructive" />
            </Button>
          </span>
        ),
    },
  ];
  const kolom: Kolom<AnggotaTim>[] = [
    {
      judul: "Anggota",
      nilai: (m) => m.name,
      isi: (m) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <AvatarAnggota anggota={m} />
          <span className="flex min-w-0 flex-col">
            <span className="flex flex-wrap items-center gap-1.5 font-semibold">
              <span className="truncate">{m.name}</span>
              {m.id === user?.id && <Badge variant="untung">Anda</Badge>}
              {m.isTenantAdmin && <Badge variant="netral">Admin</Badge>}
            </span>
            <span className="truncate text-[13px] leading-5 font-normal text-muted-foreground">{m.email}</span>
          </span>
        </span>
      ),
    },
    {
      judul: "Peran",
      nilai: peran,
      isi: (m) => {
        if (m.isTenantAdmin) return <span className="text-sm">{m.roleName}</span>;
        return (
          <Select
            aria-label={`Peran ${m.name}`}
            value={String(m.roleId ?? "none")}
            disabled={ubahAnggota.isPending || m.id === user?.id}
            onValueChange={(v) =>
              ubahAnggota.mutate({ id: m.id, data: { roleId: v === "none" ? null : Number(v) } })
            }
            className="w-48"
          >
            <SelectItem value="none">Tanpa peran</SelectItem>
            {pilihanPeran.map((r) => (
              <SelectItem key={r.id} value={String(r.id)} description={`${r.permissions.length} izin`}>
                {r.name}
              </SelectItem>
            ))}
          </Select>
        );
      },
    },
    { judul: "Status", lebarMinimum: 780, nilai: status, isi: (m) => <BadgeStatusAnggota status={m.status} /> },
    {
      judul: "Terakhir masuk",
      lebarMinimum: 920,
      nilai: (m) => m.lastLoginAt ?? "",
      isi: (m) => (
        <span className="whitespace-nowrap text-[13px] text-muted-foreground">
          {m.lastLoginAt ? waktuRelatif(m.lastLoginAt) : "Belum pernah"}
        </span>
      ),
    },
    {
      judul: "Aksi",
      isi: (m) => {
        if (m.isTenantAdmin || m.id === user?.id)
          return <span className="text-[13px] text-muted-foreground">Tidak dapat diubah</span>;
        const ditangguhkan = m.status === "suspended" || m.status === "pending";
        return (
          <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="min-h-8"
              disabled={ubahAnggota.isPending}
              onClick={() => ubahAnggota.mutate({ id: m.id, data: { status: ditangguhkan ? "active" : "suspended" } })}
            >
              {ditangguhkan ? "Aktifkan" : "Tangguhkan"}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:bg-rugi-lembut hover:text-destructive"
              onClick={() => setAkanDihapus({ jenis: "anggota", data: m })}
              aria-label={`Hapus ${m.name}`}
              title="Hapus anggota"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </span>
        );
      },
      kanan: true,
    },
  ];

  const sibukPeran = buatPeran.isPending || ubahPeran.isPending;

  return (
    <Halaman
      judul={peranSaja ? "Peran & izin" : undangan ? "Undangan tim" : "Anggota tim"}
      keterangan={
        peranSaja
          ? "Atur izin untuk setiap peran di perusahaan."
          : undangan
            ? "Tautan berlaku selama 24 jam. Kirim ulang untuk mengganti tautan lama."
            : "Undang anggota dan tentukan peran mereka."
      }
      aksi={
        peranSaja ? (
          <Button onClick={() => bukaPeran()}>
            <ShieldCheck aria-hidden="true" />
            Tambah peran
          </Button>
        ) : (
          <Button disabled={!data || buatAnggota.isPending} onClick={bukaUndang}>
            <UserPlus aria-hidden="true" />
            Undang anggota
          </Button>
        )
      }
    >
      <NavigasiBagian grup="tim" />
      {kueri.isLoading && <Memuat kartu={1} />}
      {kueri.error && !data && <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />}

      {data && (
        <Kartu>
          {undangan ? (
            <DaftarUndangan kirim={(id) => buatAnggota.mutate(id)} sibuk={buatAnggota.isPending} />
          ) : peranSaja ? (
            <DataTable
              label="Peran"
              kolom={kolomPeran}
              baris={data.roles}
              kunci={(r) => String(r.id)}
              cari={(r) => [r.description, ...r.permissions.map((k) => labelIzin(k))].join(" ")}
              filter={[{ label: "jenis", nilai: jenis }]}
              hapus={{
                izin: bisaHapus,
                pesan: "Peran terpilih akan dihapus dari perusahaan ini.",
                jalankan: (r) => api.tim.deleteRole(r.id),
                segarkan,
              }}
            />
          ) : (
            <DataTable
              label="Anggota tim"
              kolom={kolom}
              baris={data.members}
              kunci={(m) => String(m.id)}
              cari={(m) => m.email}
              filter={[
                { label: "peran", nilai: peran },
                { label: "status", nilai: status },
              ]}
              hapus={{
                izin: (m) => !m.isTenantAdmin && m.id !== user?.id,
                pesan: "Anggota terpilih akan kehilangan akses ke perusahaan ini.",
                jalankan: (m) => api.tim.deleteStaff(m.id),
                segarkan,
              }}
            />
          )}
        </Kartu>
      )}

      {/* Dialog undang anggota */}
      <Dialog
        open={!!tautan}
        onOpenChange={(open) => {
          if (!open) setTautan("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tautan undangan lokal</DialogTitle>
            <DialogDescription>
              SMTP belum diatur. Email tidak dikirim. Salin tautan ini untuk mencoba alur undangan di browser lain.
            </DialogDescription>
          </DialogHeader>
          <Input readOnly aria-label="Tautan undangan" value={tautan} onFocus={(e) => e.target.select()} />
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(tautan);
                toast.success("Tautan disalin.");
              } catch {
                toast.error("Salin tautan secara manual.");
              }
            }}
          >
            Salin tautan
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={dialogAnggota} onOpenChange={(buka) => !buatAnggota.isPending && setDialogAnggota(buka)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Undang anggota tim</DialogTitle>
            <DialogDescription>Anggota membuat kata sandi sendiri lewat tautan email yang berlaku 24 jam.</DialogDescription>
          </DialogHeader>
          {!pilihanPeran.length ? (
            <Button asChild>
              <Link href="/dashboard/tim/peran">Buat peran anggota terlebih dahulu</Link>
            </Button>
          ) : (
            <form onSubmit={kirimAnggota} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tim-email">Email</Label>
                <Input
                  id="tim-email"
                  type="email"
                  inputMode="email"
                  value={emailAnggota}
                  onChange={(e) => setEmailAnggota(e.target.value)}
                  placeholder="staf@perusahaan.co.id"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tim-peran">Peran</Label>
                <Select required id="tim-peran" placeholder="Pilih peran" value={roleAnggota} onValueChange={setRoleAnggota}>
                  {pilihanPeran.map((r) => (
                    <SelectItem key={r.id} value={String(r.id)} description={`${r.permissions.length} izin`}>
                      {r.name}
                    </SelectItem>
                  ))}
                </Select>
              </div>
              {galatAnggota && (
                <p
                  role="alert"
                  className="rounded-lg border border-rugi-garis bg-rugi-lembut px-3 py-2 text-sm text-destructive"
                >
                  {galatAnggota}
                </p>
              )}
              <DialogFooter className="-mx-6 -mb-6 mt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogAnggota(false)}
                  disabled={buatAnggota.isPending}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={buatAnggota.isPending}>
                  {buatAnggota.isPending ? "Mengirim…" : "Kirim undangan"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog peran */}
      <Dialog open={Boolean(dialogPeran)} onOpenChange={(buka) => !sibukPeran && !buka && setDialogPeran(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>
              {dialogPeran?.mode === "ubah" ? `Ubah peran ${dialogPeran.peran.name}` : "Tambah peran kustom"}
            </DialogTitle>
            <DialogDescription>
              Pilih izin yang dimiliki anggota dengan peran ini. Izin berlaku di seluruh API dan menu dashboard.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimPeran} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="peran-nama">Nama peran</Label>
                <Input
                  id="peran-nama"
                  value={namaPeran}
                  onChange={(e) => setNamaPeran(e.target.value)}
                  placeholder="Contoh: Media Buyer Senior"
                  maxLength={60}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="peran-deskripsi">
                  Deskripsi <span className="font-normal text-muted-foreground">(opsional)</span>
                </Label>
                <Input
                  id="peran-deskripsi"
                  value={deskripsiPeran}
                  onChange={(e) => setDeskripsiPeran(e.target.value)}
                  placeholder="Ringkasan tanggung jawab"
                  maxLength={200}
                />
              </div>
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className="text-sm font-semibold">
                Izin <span className="font-normal text-muted-foreground">({izinPeran.length} dipilih)</span>
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {kelompok.map((g) => {
                  const keys = g.items.map((i) => i.key);
                  const semua = keys.every((k) => izinPeran.includes(k));
                  return (
                    <div key={g.group} className="flex flex-col gap-2 rounded-xl border bg-background/60 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">{g.group}</p>
                        <button
                          type="button"
                          onClick={() => alihkanGrup(keys)}
                          className="rounded px-1.5 py-0.5 text-[12px] font-semibold text-primary hover:bg-accent"
                        >
                          {semua ? "Kosongkan" : "Pilih semua"}
                        </button>
                      </div>
                      <ul className="flex flex-col gap-2">
                        {g.items.map((item) => (
                          <li key={item.key}>
                            <label className="flex cursor-pointer items-start gap-2 text-sm leading-5">
                              <input
                                type="checkbox"
                                checked={izinPeran.includes(item.key)}
                                onChange={() => alihkanIzin(item.key)}
                                className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                              />
                              <span className="min-w-0">
                                <span className="block">{item.label}</span>
                                <code className="font-mono text-[11px] text-muted-foreground">{item.key}</code>
                              </span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            {galatPeran && (
              <p
                role="alert"
                className="rounded-lg border border-rugi-garis bg-rugi-lembut px-3 py-2 text-sm text-destructive"
              >
                {galatPeran}
              </p>
            )}
            <DialogFooter className="-mx-6 -mb-6 mt-1">
              <Button type="button" variant="outline" onClick={() => setDialogPeran(null)} disabled={sibukPeran}>
                Batal
              </Button>
              <Button type="submit" disabled={sibukPeran}>
                {sibukPeran ? "Menyimpan…" : dialogPeran?.mode === "ubah" ? "Simpan perubahan" : "Buat peran"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog hapus anggota / peran */}
      <Dialog
        open={Boolean(akanDihapus)}
        onOpenChange={(buka) => !buka && !hapusAnggota.isPending && !hapusPeran.isPending && setAkanDihapus(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{akanDihapus?.jenis === "anggota" ? "Hapus anggota tim?" : "Hapus peran?"}</DialogTitle>
            <DialogDescription>
              {akanDihapus?.jenis === "anggota" ? (
                <>
                  Akun <strong className="font-semibold text-foreground">{akanDihapus.data.name}</strong> (
                  {akanDihapus.data.email}) akan dihapus dari perusahaan ini dan tidak dapat masuk lagi.
                </>
              ) : (
                <>
                  Peran <strong className="font-semibold text-foreground">{akanDihapus?.data.name}</strong> akan dihapus
                  permanen. Peran hanya dapat dihapus bila tidak dipakai anggota mana pun.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="-mx-6 -mb-6 mt-1">
            <Button
              variant="outline"
              onClick={() => setAkanDihapus(null)}
              disabled={hapusAnggota.isPending || hapusPeran.isPending}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              disabled={hapusAnggota.isPending || hapusPeran.isPending}
              onClick={() => {
                if (!akanDihapus) return;
                if (akanDihapus.jenis === "anggota") hapusAnggota.mutate(akanDihapus.data.id);
                else hapusPeran.mutate(akanDihapus.data.id);
              }}
            >
              {hapusAnggota.isPending || hapusPeran.isPending ? "Menghapus…" : "Ya, hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Halaman>
  );
}
