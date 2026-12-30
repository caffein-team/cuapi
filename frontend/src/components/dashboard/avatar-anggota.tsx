"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api/klien";
import { useAuth } from "@/lib/auth";

type Anggota = { id: number; name: string; avatarUrl: string | null };

export function AvatarAnggota({ anggota, besar }: { anggota: Anggota; besar?: boolean }) {
  const { name, avatarUrl } = anggota;
  const foto = useQuery({
    queryKey: ["avatar", avatarUrl],
    queryFn: () => api.profil.foto(avatarUrl!),
    enabled: !!avatarUrl?.endsWith(".webp"),
    retry: false,
    staleTime: Infinity,
  });
  const [awal = "?", kedua] = name.toUpperCase().match(/\p{L}+/gu) ?? [];
  const huruf = kedua ? Array.from(awal)[0] + Array.from(kedua)[0] : Array.from(awal).slice(0, 2).join("");
  return (
    <Avatar aria-hidden className={besar ? "size-16" : "size-8"}>
      {foto.data && <AvatarImage src={foto.data.src} alt="" />}
      <AvatarFallback className="bg-accent font-semibold text-accent-foreground">
        {huruf}
      </AvatarFallback>
    </Avatar>
  );
}

const awal = { zoom: 1, x: 0, y: 0 };
const batas = (v: number) => Math.min(1, Math.max(-1, v));

function PotongFoto({
  gambar,
  sibuk,
  simpan,
  batal,
}: {
  gambar: HTMLImageElement;
  sibuk: boolean;
  simpan: (data: FormData) => void;
  batal: () => void;
}) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const geser = useRef<{ x: number; y: number } | null>(null);
  const [posisi, atur] = useState(awal);
  const { x, y, zoom } = posisi;
  const skala = (512 * zoom) / Math.min(gambar.naturalWidth, gambar.naturalHeight);
  const w = gambar.naturalWidth * skala,
    h = gambar.naturalHeight * skala;
  useEffect(() => {
    const ctx = kanvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 512);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(gambar, ((512 - w) * (1 - x)) / 2, ((512 - h) * (1 - y)) / 2, w, h);
  }, [gambar, w, h, x, y]);
  function kirim() {
    kanvas.current?.toBlob((blob) => {
      if (!blob) return toast.error("Foto tidak dapat diproses.");
      const data = new FormData();
      data.set("avatar", blob, "avatar.png");
      simpan(data);
    }, "image/png");
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !sibuk) batal();
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Atur foto profil</DialogTitle>
          <DialogDescription>Geser foto di dalam lingkaran atau gunakan pengatur posisi.</DialogDescription>
        </DialogHeader>
        <canvas
          width={512}
          height={512}
          ref={kanvas}
          aria-label="Pratinjau foto profil"
          className="mx-auto aspect-square w-full max-w-60 cursor-grab touch-none rounded-full bg-muted ring-1 ring-border active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            geser.current = { x: e.clientX, y: e.clientY };
          }}
          onLostPointerCapture={() => {
            geser.current = null;
          }}
          onPointerMove={(e) => {
            const lalu = geser.current;
            if (!lalu) return;
            const k = 1024 / e.currentTarget.clientWidth;
            const dx = (e.clientX - lalu.x) * k,
              dy = (e.clientY - lalu.y) * k;
            geser.current = { x: e.clientX, y: e.clientY };
            atur((p) => ({
              ...p,
              x: w > 512 ? batas(p.x + dx / (w - 512)) : 0,
              y: h > 512 ? batas(p.y + dy / (h - 512)) : 0,
            }));
          }}
        />
        <div className="grid gap-2">
          {(["zoom", "x", "y"] as const).map((key) => (
            <label key={key} className="flex items-center justify-between gap-3 text-sm">
              {{ zoom: "Perbesar", x: "Horizontal", y: "Vertikal" }[key]}
              <input
                type="range"
                className="w-3/5 accent-primary"
                min={key === "zoom" ? 1 : -1}
                max={key === "zoom" ? 4 : 1}
                step="0.01"
                disabled={(key === "x" && w <= 512) || (key === "y" && h <= 512)}
                value={posisi[key]}
                onChange={(e) => atur({ ...posisi, [key]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => atur(awal)}>
            <RotateCcw />
            Atur ulang
          </Button>
          <Button disabled={sibuk} onClick={kirim}>
            {sibuk ? "Menyimpan…" : "Simpan foto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EditorAvatar() {
  const { user, segarkan } = useAuth();
  const klien = useQueryClient();
  const [gambar, pilih] = useState<HTMLImageElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const ubah = useMutation({
    mutationFn: api.profil.avatar,
    onSuccess: async () => {
      await segarkan();
      pilih(null);
      void klien.invalidateQueries({ queryKey: ["tim"] });
      toast.success("Avatar diperbarui.");
    },
    onError: (e) => toast.error(e.message),
  });
  async function buka(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024)
      return toast.error("Pilih JPG, PNG atau WebP hingga 8 MB.");
    const foto = new Image();
    const url = URL.createObjectURL(file);
    try {
      foto.src = url;
      await foto.decode();
      if (foto.naturalWidth * foto.naturalHeight > 40000000) return toast.error("Gunakan foto di bawah 40 megapiksel.");
      pilih(foto);
    } catch {
      toast.error("Foto tidak bisa dibuka.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="file"
        ref={input}
        hidden
        accept="image/jpeg,image/png,image/webp"
        aria-label="File foto profil"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void buka(file);
        }}
      />
      <Button variant="outline" disabled={ubah.isPending} onClick={() => input.current?.click()}>
        <Camera />
        Unggah foto
      </Button>
      {user?.avatarUrl?.endsWith(".webp") && (
        <Button variant="ghost" disabled={ubah.isPending} onClick={() => ubah.mutate(null)}>
          Hapus foto
        </Button>
      )}
      <p className="w-full text-xs text-muted-foreground">
        JPG, PNG atau WebP hingga 8 MB. Tanpa foto, avatar memakai inisial nama Anda.
      </p>
      {gambar && (
        <PotongFoto gambar={gambar} sibuk={ubah.isPending} batal={() => pilih(null)} simpan={(data) => ubah.mutate(data)} />
      )}
    </div>
  );
}
