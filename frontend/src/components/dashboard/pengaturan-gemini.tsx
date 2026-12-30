"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectItem } from "@/components/ui/select";
import { api } from "@/lib/api/klien";
import type { ModelGemini } from "@/lib/tipe";
import { GagalMuat, JudulKartu, Kartu, Memuat } from "./kartu";

export function PengaturanGemini({ userId, bolehPakai }: { userId: number; bolehPakai: boolean }) {
  const klien = useQueryClient();
  const queryKey = ["agent-settings", userId];
  const kueri = useQuery({ queryKey, queryFn: api.agen.pengaturan });
  const [kunci, setKunci] = useState("");
  const [daftar, setDaftar] = useState<ModelGemini[]>([]);
  const [model, setModel] = useState("");
  const [proses, setProses] = useState<"muat" | "simpan" | "hapus" | null>(null);
  const [galat, setGalat] = useState("");
  const [konfirmasi, setKonfirmasi] = useState(false);
  const sibuk = proses !== null;
  const data = kueri.data;
  if (!data)
    return kueri.error ? (
      <GagalMuat pesan={kueri.error.message} ulangi={() => void kueri.refetch()} />
    ) : (
      <Memuat kartu={1} />
    );

  async function jalankan(aksi: "muat" | "simpan" | "hapus") {
    setProses(aksi);
    setGalat("");
    const apiKey = kunci.trim() || undefined;
    try {
      if (aksi === "muat") {
        const hasil = await api.agen.model(apiKey);
        setDaftar(hasil);
        setModel(hasil.find((m) => m.id === data?.model)?.id ?? "");
        return;
      }
      const baru = aksi === "hapus" ? await api.agen.hapusKunci() : await api.agen.simpan(model, apiKey);
      setKunci("");
      setDaftar([]);
      setModel("");
      klien.setQueryData(queryKey, baru);
      void klien.invalidateQueries({ queryKey: ["agent-tools"] });
      toast.success(baru.configured ? "Pengaturan Gemini disimpan." : "API key dihapus dari Cuapi.");
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Pengaturan gagal diperbarui.");
    } finally {
      setProses(null);
      setKonfirmasi(false);
    }
  }

  return (
    <Kartu className="gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <JudulKartu
          judul="Google AI Studio"
          keterangan={data.model ? `Model tersimpan: ${data.model}` : "Belum ada API key tersimpan."}
        />
        <Badge variant={data.configured ? "untung" : "netral"}>{data.configured ? "Gemini" : "Mode lokal"}</Badge>
      </div>
      {bolehPakai ? (
        <>
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="gemini-key">API key pribadi</Label>
              <a
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
              >
                Buat API key <ExternalLink className="size-3.5" />
              </a>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="gemini-key"
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                maxLength={512}
                placeholder={
                  data.configured ? "Kosongkan untuk memakai kunci tersimpan" : "Tempel API key dari Google AI Studio"
                }
                disabled={sibuk}
                value={kunci}
                onChange={(e) => {
                  setKunci(e.target.value);
                  setDaftar([]);
                  setModel("");
                  setGalat("");
                }}
              />
              <Button
                variant="outline"
                disabled={sibuk || (!kunci.trim() && !data.configured)}
                onClick={() => void jalankan("muat")}
              >
                {proses === "muat" ? "Memeriksa…" : "Muat model"}
              </Button>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="gemini-model">Model Gemini</Label>
            <Select
              id="gemini-model"
              value={model}
              onValueChange={setModel}
              disabled={sibuk || !daftar.length}
              placeholder={daftar.length ? "Pilih model" : "Muat model untuk melihat pilihan"}
            >
              {daftar.map((m) => (
                <SelectItem key={m.id} value={m.id} description={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </Select>
          </div>
          <p className="text-[13px] leading-5 text-muted-foreground">
            Cuapi menyimpan kunci Anda dalam bentuk terenkripsi. Saat Gemini aktif, pesan, riwayat percakapan terkait, dan
            hasil alat dikirim ke Google. Kuota dan biaya mengikuti proyek Google AI Studio Anda.
          </p>
        </>
      ) : (
        <p>Hubungi admin untuk memperoleh izin menggunakan Agen AI.</p>
      )}
      {galat && (
        <p role="alert" className="text-sm text-destructive">
          {galat}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {bolehPakai && (
          <>
            <Button disabled={sibuk || !model} onClick={() => void jalankan("simpan")}>
              {proses === "simpan" ? "Menyimpan…" : "Simpan pengaturan"}
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/agen">Buka Agen AI</Link>
            </Button>
          </>
        )}
        {data.configured && (
          <Button
            variant="ghost"
            className="text-destructive sm:ml-auto"
            disabled={sibuk}
            onClick={() => setKonfirmasi(true)}
          >
            <Trash2 /> Hapus kunci
          </Button>
        )}
      </div>
      <Dialog open={konfirmasi} onOpenChange={setKonfirmasi}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus API key dari Cuapi?</DialogTitle>
            <DialogDescription>Agen kembali ke mode lokal. Kunci di Google AI Studio tetap berlaku.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={sibuk} onClick={() => setKonfirmasi(false)}>
              Batal
            </Button>
            <Button variant="destructive" disabled={sibuk} onClick={() => void jalankan("hapus")}>
              Hapus kunci
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Kartu>
  );
}
