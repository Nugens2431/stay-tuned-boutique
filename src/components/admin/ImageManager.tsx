"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Trash2, Upload, Loader2 } from "lucide-react";

export type Img = { url: string; alt?: string };

export async function uploadFile(file: File, folder: string) {
  const fd = new FormData(); fd.append("file", file); fd.append("folder", folder);
  const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Upload failed");
  return d.url as string;
}

export function ImageManager({ value, onChange, folder = "products", max = 12 }: { value: Img[]; onChange: (v: Img[]) => void; folder?: string; max?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const list = [...files].slice(0, max - value.length);
    setBusy(list.length);
    const added: Img[] = [];
    for (const f of list) {
      try { added.push({ url: await uploadFile(f, folder) }); } catch (e) { setError(e instanceof Error ? e.message : "Upload failed"); }
      setBusy((b) => b - 1);
    }
    onChange([...value, ...added]);
    if (input.current) input.current.value = "";
  }
  const move = (i: number, d: number) => { const n = [...value]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); onChange(n); };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {value.map((img, i) => (
          <div key={img.url + i} className="group overflow-hidden rounded-md border border-line bg-white">
            <div className="relative aspect-[3/4] bg-ivory">
              <Image src={img.url} alt={img.alt || ""} fill sizes="200px" className="object-cover" />
              {i === 0 && <span className="absolute left-2 top-2 rounded bg-deep px-2 py-0.5 text-[10px] text-ivory">Main</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/60 to-transparent p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                <div className="flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded bg-white/90 p-1.5 disabled:opacity-30" aria-label="Move left"><ArrowLeft size={13} /></button>
                  <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="rounded bg-white/90 p-1.5 disabled:opacity-30" aria-label="Move right"><ArrowRight size={13} /></button>
                </div>
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="rounded bg-white/90 p-1.5 text-danger" aria-label="Remove image"><Trash2 size={13} /></button>
              </div>
            </div>
            <input value={img.alt ?? ""} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
              placeholder="Alt text (for SEO)" className="w-full border-t border-line px-2 py-1.5 text-xs focus:outline-none" />
          </div>
        ))}
        {value.length < max && (
          <button type="button" onClick={() => input.current?.click()} disabled={busy > 0}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-line bg-white text-sm text-muted transition hover:border-aqua-teal hover:text-aqua-teal">
            {busy > 0 ? <><Loader2 className="animate-spin" size={22} /> Uploading {busy}…</> : <><Upload size={22} /> Add images</>}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <p className="mt-2 text-xs text-muted">First image is the main photo. Use portrait images (3:4), at least 1200px tall. JPG/PNG/WebP up to 6 MB.</p>
    </div>
  );
}
