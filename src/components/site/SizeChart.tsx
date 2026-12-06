"use client";
import { useEffect, useState } from "react";
import { Ruler, X } from "lucide-react";
import type { SizeChartTable } from "@/db/schema";

/** "Size chart" link that opens the product's (or the site's default) measurement table. */
export function SizeChart({ chart }: { chart: SizeChartTable | null }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);
  if (!chart || !chart.rows.length || !chart.columns.length) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-aqua-teal underline-offset-4 hover:underline">
        <Ruler size={13} /> Size chart
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Size chart">
          <div className="absolute inset-0 bg-rich/50" onClick={() => setOpen(false)} />
          <div className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto bg-ivory-light p-6 sm:p-8">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-4 top-4 p-1 text-deep" aria-label="Close"><X size={20} /></button>
            <h2 className="text-3xl">Size chart</h2>
            <div className="gold-rule mt-3" />
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[320px] text-sm">
                <thead><tr className="border-b border-gold/60 text-left text-[11px] uppercase tracking-[0.14em] text-muted">{chart.columns.map((c, i) => <th key={i} className="py-2 pr-3 font-medium">{c}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {chart.rows.map((r, i) => <tr key={i}>{chart.columns.map((_, j) => <td key={j} className={j === 0 ? "py-2.5 pr-3 font-medium text-deep" : "py-2.5 pr-3"}>{r[j] ?? ""}</td>)}</tr>)}
                </tbody>
              </table>
            </div>
            {chart.note && <p className="mt-4 text-xs leading-5 text-muted">{chart.note}</p>}
          </div>
        </div>
      )}
    </>
  );
}
