"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";

/** Input kata sandi dengan tombol tampilkan/sembunyikan. */
export function InputSandi(props: Omit<ComponentProps<typeof Input>, "type">) {
  const [tampil, setTampil] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={tampil ? "text" : "password"} className="pr-12" />
      <button
        type="button"
        onClick={() => setTampil((v) => !v)}
        aria-label={tampil ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        title={tampil ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        className="absolute top-1/2 right-1 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        {tampil ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
      </button>
    </div>
  );
}
