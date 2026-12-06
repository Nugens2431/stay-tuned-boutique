"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { Upload, Loader2, X } from "lucide-react";
import { uploadFile } from "./ImageManager";

/** Uploads one image and exposes its URL through a hidden input (for server-action forms) or onChange. */
export function SingleImageField({ name, defaultValue, folder = "categories", onChange, aspect = "aspect-[4/5]" }: {
  name?: string; defaultValue?: string | null; folder?: string; onChange?: (url: string) => void; aspect?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const update = (u: string) => { setUrl(u); onChange?.(u); };
  return (
    <div>
      {name && <input type="hidden" name={name} value={url} />}
      <div className={`relative ${aspect} w-full max-w-[220px] overflow-hidden rounded-md border border-dashed border-line bg-ivory/40`}>
        {url ? (
          <>
            <Image src={url} alt="" fill sizes="220px" className="object-cover" />
            <button type="button" onClick={() => update("")} className="absolute right-2 top-2 rounded bg-white/90 p-1 text-danger" aria-label="Remove image"><X size={14} /></button>
          </>
        ) : (
          <button type="button" onClick={() => ref.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-muted hover:text-aqua-teal">
            {busy ? <Loader2 className="animate-spin" /> : <Upload />}{busy ? "Uploading…" : "Upload image"}
          </button>
        )}
      </div>
      {url && <button type="button" onClick={() => ref.current?.click()} className="mt-2 text-xs text-aqua-teal hover:underline">Replace</button>}
      <input ref={ref} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        setBusy(true); setErr("");
        try { update(await uploadFile(f, folder)); } catch (x) { setErr(x instanceof Error ? x.message : "Upload failed"); }
        setBusy(false); e.target.value = "";
      }} />
      {err && <p className="mt-1 text-xs text-danger">{err}</p>}
    </div>
  );
}
