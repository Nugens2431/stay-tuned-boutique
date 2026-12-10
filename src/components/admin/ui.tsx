import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className, title, action }: { children: React.ReactNode; className?: string; title?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("rounded-lg border border-line bg-white", className)}>
      {title && <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="font-sans text-sm font-semibold text-deep">{title}</h2>{action}</div>}
      <div className={title ? "p-5" : "p-5"}>{children}</div>
    </section>
  );
}

const TONES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200", new: "bg-amber-50 text-amber-800 ring-amber-200",
  confirmed: "bg-mist text-deep ring-seafoam", paid: "bg-emerald-50 text-emerald-800 ring-emerald-200", active: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  in_stitching: "bg-violet-50 text-violet-800 ring-violet-200", in_progress: "bg-violet-50 text-violet-800 ring-violet-200", quoted: "bg-sky-50 text-sky-800 ring-sky-200",
  ready: "bg-sky-50 text-sky-800 ring-sky-200", shipped: "bg-blue-50 text-blue-800 ring-blue-200", delivered: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  converted: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  cancelled: "bg-stone-100 text-stone-600 ring-stone-200", closed: "bg-stone-100 text-stone-600 ring-stone-200", archived: "bg-stone-100 text-stone-600 ring-stone-200", draft: "bg-stone-100 text-stone-600 ring-stone-200",
  failed: "bg-red-50 text-red-700 ring-red-200", refunded: "bg-red-50 text-red-700 ring-red-200",
  approved: "bg-emerald-50 text-emerald-800 ring-emerald-200", hidden: "bg-stone-100 text-stone-600 ring-stone-200",
};

export function Badge({ value }: { value: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ring-1 ring-inset", TONES[value] ?? "bg-stone-100 text-stone-700 ring-stone-200")}>{value.replace(/_/g, " ")}</span>;
}

export function StatCard({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-white p-5">
      <div className="flex items-center justify-between"><p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p><span className="text-gold">{icon}</span></div>
      <p className="mt-3 font-serif text-3xl text-deep">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="px-6 py-14 text-center"><p className="font-serif text-2xl text-deep">{title}</p>{children && <div className="mt-2 text-sm text-muted">{children}</div>}</div>;
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full min-w-[720px] text-sm">
        <thead><tr className="border-b border-line bg-ivory/50">{head.map((h, i) => <th key={i} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ items, active }: { items: { label: string; href: string; key: string; count?: number }[]; active: string }) {
  return (
    <div className="scrollbar-none mb-5 flex gap-1 overflow-x-auto border-b border-line">
      {items.map((t) => (
        <Link key={t.key} href={t.href} className={cn("-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm transition", active === t.key ? "border-deep font-medium text-deep" : "border-transparent text-muted hover:text-deep")}>
          {t.label}{t.count !== undefined && <span className="ml-1.5 text-xs text-muted">{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-5 flex items-center justify-between text-sm">
      <span className="text-muted">Page {page} of {pages}</span>
      <div className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className="rounded-md border border-line bg-white px-3 py-1.5 hover:border-deep">Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className="rounded-md border border-line bg-white px-3 py-1.5 hover:border-deep">Next</Link>}
      </div>
    </div>
  );
}

export function SearchBox({ placeholder, defaultValue, hidden }: { placeholder: string; defaultValue?: string; hidden?: Record<string, string | undefined> }) {
  return (
    <form className="mb-5">
      {Object.entries(hidden ?? {}).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <input name="q" defaultValue={defaultValue} placeholder={placeholder} className="field max-w-md rounded-md" aria-label="Search" />
    </form>
  );
}

export const btn = "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition disabled:opacity-50";
export const btnPrimary = `${btn} bg-deep text-ivory hover:bg-aqua-teal`;
export const btnSecondary = `${btn} border border-line bg-white text-deep hover:border-deep`;
export const btnDanger = `${btn} border border-danger/30 bg-white text-danger hover:bg-danger hover:text-white`;
export const inputCls = "field rounded-md py-2.5";
