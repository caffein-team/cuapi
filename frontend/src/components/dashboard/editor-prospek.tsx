"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectItem } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";
import { labelPlatform, waktu } from "@/lib/format";
import { tanggalJakarta } from "@/lib/periode";
import type { CrmData, FormProspek, Prospek, Tahap } from "@/lib/tipe";

export const tahap: Record<Tahap, string> = {
  new: "Baru",
  contacted: "Dihubungi",
  qualified: "Berkualitas",
  won: "Berhasil",
  lost: "Gagal",
};

export function EditorProspek({
  data,
  prospek,
  idKampanye,
  tutup,
  kelola,
  jadwal,
}: {
  data: CrmData;
  prospek?: Prospek;
  idKampanye?: number;
  tutup: () => void;
  kelola: boolean;
  jadwal: boolean;
}) {
  const { user } = useAuth();
  const [status, setStatus] = useState<Tahap>(prospek?.stage ?? "new");
  const selesai = status === "won" || status === "lost";
  const klien = useQueryClient();
  const riwayat = useQuery({
    queryKey: ["crm", "riwayat", prospek?.id],
    queryFn: () => api.crm.riwayat(prospek!.id),
    enabled: !!prospek,
  });
  const simpan = useMutation({
    mutationFn: (isi: FormProspek) => api.crm.simpan(isi, prospek?.id),
    onSuccess: () => {
      tutup();
      void klien.invalidateQueries({ queryKey: ["crm"] });
      toast.success(prospek ? "Prospek diperbarui." : "Prospek ditambahkan.");
    },
  });
  function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const v = (key: string) => String(form.get(key) ?? "").trim();
    simpan.mutate({
      name: v("name"),
      phone: v("phone"),
      email: v("email"),
      campaignId: Number(v("campaignId")) || null,
      ownerId: Number(v("ownerId")) || null,
      stage: status,
      amount: Number(v("amount")),
      acquired: v("acquired"),
      followUp: selesai ? null : v("followUp") || null,
      note: v("note"),
    });
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !simpan.isPending) tutup();
      }}
    >
      <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>{prospek ? "Detail prospek" : "Tambah prospek"}</SheetTitle>
          <SheetDescription>Isi email atau telepon. Pilih kampanye agar penjualan masuk ke hasil CRM.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <form id="form-prospek" onSubmit={kirim}>
            <fieldset
              disabled={!kelola || simpan.isPending}
              className="grid min-w-0 gap-3 sm:grid-cols-2 [&>div]:grid [&>div]:min-w-0 [&>div]:gap-1.5"
            >
              <div className="sm:col-span-2">
                <Label htmlFor="crm-nama">Nama prospek</Label>
                <Input id="crm-nama" name="name" required maxLength={120} defaultValue={prospek?.name} />
              </div>
              <div>
                <Label htmlFor="crm-email">Email</Label>
                <Input id="crm-email" type="email" name="email" maxLength={254} defaultValue={prospek?.email} />
              </div>
              <div>
                <Label htmlFor="crm-telp">Telepon</Label>
                <Input id="crm-telp" type="tel" name="phone" maxLength={30} defaultValue={prospek?.phone} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="crm-asal">Kampanye asal</Label>
                <Select
                  id="crm-asal"
                  name="campaignId"
                  defaultValue={String((prospek ? prospek.campaignId : idKampanye) ?? 0)}
                >
                  <SelectItem value="0">Tanpa kampanye</SelectItem>
                  {data.campaigns.map((k) => {
                    const platform = labelPlatform[k.platform];
                    const akun = k.account.startsWith(platform) ? k.account : `${platform} · ${k.account}`;
                    return (
                      <SelectItem key={k.id} value={String(k.id)} description={akun}>
                        {k.name}
                      </SelectItem>
                    );
                  })}
                </Select>
              </div>
              <div>
                <Label htmlFor="crm-pic">Penanggung jawab</Label>
                <Select id="crm-pic" name="ownerId" defaultValue={String((prospek ? prospek.ownerId : user?.id) ?? 0)}>
                  <SelectItem value="0">Belum ditugaskan</SelectItem>
                  {data.members
                    .filter((m) => m.status === "active" || m.id === prospek?.ownerId)
                    .map((m) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {m.name}
                        {m.status !== "active" ? " (nonaktif)" : ""}
                      </SelectItem>
                    ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="crm-masuk">Tanggal masuk</Label>
                <Input
                  type="date"
                  id="crm-masuk"
                  name="acquired"
                  required
                  max={tanggalJakarta()}
                  defaultValue={prospek?.acquired ?? tanggalJakarta()}
                />
              </div>
              <div>
                <Label htmlFor="crm-tahap">Tahap</Label>
                <Select id="crm-tahap" value={status} onValueChange={(v: Tahap) => setStatus(v)}>
                  {Object.entries(tahap).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="crm-nilai">{status === "won" ? "Nilai penjualan" : "Potensi penjualan"} (Rp)</Label>
                <Input
                  id="crm-nilai"
                  name="amount"
                  type="number"
                  inputMode="numeric"
                  min={status === "won" ? 1 : 0}
                  max={9999999999999}
                  required={status === "won"}
                  defaultValue={prospek?.amount || ""}
                  placeholder="0"
                />
              </div>
              {!selesai && (
                <div className="sm:col-span-2">
                  <Label htmlFor="crm-jadwal">Tindak lanjut berikutnya</Label>
                  <Input type="date" name="followUp" id="crm-jadwal" defaultValue={prospek?.followUp ?? ""} />
                </div>
              )}
              {kelola && (
                <div className="sm:col-span-2">
                  <Label htmlFor="crm-catatan">Catatan baru</Label>
                  <Textarea
                    id="crm-catatan"
                    name="note"
                    maxLength={1500}
                    placeholder="Contoh: Kirim penawaran setelah demo produk."
                  />
                </div>
              )}
            </fieldset>
          </form>
          {prospek && (
            <section className="mt-5 space-y-3 border-t pt-4">
              <h3 className="font-semibold">Riwayat aktivitas</h3>
              {riwayat.error && <p role="alert">{riwayat.error.message}</p>}
              {riwayat.data?.map((a) => (
                <article className="border-l-2 pl-3 wrap-anywhere" key={a.id}>
                  <p className="text-xs text-muted-foreground">
                    {waktu(a.createdAt)} · {a.author} · {tahap[a.stage]}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{a.note}</p>
                </article>
              ))}
            </section>
          )}
        </div>
        <div className="border-t p-4">
          {simpan.error && (
            <p role="alert" className="mb-2 text-destructive">
              {simpan.error.message}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={tutup} disabled={simpan.isPending}>
              Tutup
            </Button>
            {kelola && (
              <Button type="submit" form="form-prospek" disabled={simpan.isPending}>
                {simpan.isPending ? "Menyimpan…" : jadwal ? "Simpan tindak lanjut" : "Simpan prospek"}
              </Button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
