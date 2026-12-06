"use client";
import { Plus, Trash2, X } from "lucide-react";
import type { SizeChartTable } from "@/db/schema";
import { btnSecondary, inputCls } from "./ui";
import { cn } from "@/lib/utils";

/** Editable size-chart grid: add/remove columns (Size, Bust, Waist…) and rows. */
export function SizeChartEditor({ value, onChange }: { value: SizeChartTable; onChange: (v: SizeChartTable) => void }) {
  const cols = value.columns.length ? value.columns : ["Size"];
  const setCell = (r: number, c: number, v: string) => onChange({ ...value, columns: cols, rows: value.rows.map((row, i) => (i === r ? cols.map((_, j) => (j === c ? v : row[j] ?? "")) : row)) });
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr>
              {cols.map((c, j) => (
                <th key={j} className="pb-2 pr-2 text-left">
                  <div className="flex items-center gap-1">
                    <input value={c} onChange={(e) => onChange({ ...value, columns: cols.map((x, k) => (k === j ? e.target.value : x)) })}
                      className={cn(inputCls, "py-1.5 text-xs font-semibold uppercase tracking-wider")} aria-label={`Column ${j + 1} heading`} />
                    {j > 0 && <button type="button" onClick={() => onChange({ ...value, columns: cols.filter((_, k) => k !== j), rows: value.rows.map((r) => r.filter((_, k) => k !== j)) })}
                      className="p-1 text-muted hover:text-danger" aria-label={`Remove column ${c}`}><X size={14} /></button>}
                  </div>
                </th>
              ))}
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {value.rows.map((r, i) => (
              <tr key={i}>
                {cols.map((_, j) => <td key={j} className="py-1 pr-2"><input value={r[j] ?? ""} onChange={(e) => setCell(i, j, e.target.value)} className={cn(inputCls, "py-1.5")} /></td>)}
                <td><button type="button" onClick={() => onChange({ ...value, rows: value.rows.filter((_, k) => k !== i) })} className="p-2 text-danger" aria-label="Remove row"><Trash2 size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {value.rows.length === 0 && <p className="py-3 text-sm text-muted">No rows yet — the “Size chart” link stays hidden until you add measurements.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => onChange({ ...value, columns: cols, rows: [...value.rows, cols.map(() => "")] })} className={btnSecondary}><Plus size={14} /> Add row</button>
        <button type="button" onClick={() => onChange({ ...value, columns: [...cols, "New"], rows: value.rows.map((r) => [...r, ""]) })} className={btnSecondary}><Plus size={14} /> Add column</button>
      </div>
      <label className="mt-4 block"><span className="label">Note under the chart</span>
        <input value={value.note ?? ""} onChange={(e) => onChange({ ...value, note: e.target.value })} placeholder="e.g. All measurements are in inches" className={inputCls} /></label>
    </div>
  );
}
