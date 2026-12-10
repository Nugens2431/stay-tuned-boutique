import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import type { ReviewSummary } from "@/lib/reviews";
import { cn } from "@/lib/utils";

/** Read-only stars; supports halves via a clipped overlay. */
export function Stars({ value, size = 16, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn("relative inline-flex", className)} role="img" aria-label={`${value} out of 5 stars`}>
      <span className="flex text-line">{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} fill="currentColor" strokeWidth={0} />)}</span>
      <span className="absolute inset-0 flex overflow-hidden text-gold" style={{ width: `${(Math.max(0, Math.min(5, value)) / 5) * 100}%` }}>
        {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} fill="currentColor" strokeWidth={0} className="shrink-0" />)}
      </span>
    </span>
  );
}

/** Compact “★★★★★ 4.8 (12 reviews)” line for product pages. */
export function RatingLine({ summary, href = "#reviews" }: { summary: ReviewSummary; href?: string }) {
  if (!summary.count) return null;
  return (
    <a href={href} className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-deep">
      <Stars value={summary.average} size={15} />
      <span className="text-deep">{summary.average.toFixed(1)}</span>
      <span>({summary.count} review{summary.count === 1 ? "" : "s"})</span>
    </a>
  );
}

/** Big average + distribution bars. */
export function ReviewSummaryCard({ summary }: { summary: ReviewSummary }) {
  return (
    <div className="border border-line bg-white p-7">
      {summary.count ? (
        <>
          <div className="flex items-end gap-3">
            <span className="font-serif text-6xl leading-none text-deep">{summary.average.toFixed(1)}</span>
            <span className="pb-1 text-sm text-muted">out of 5</span>
          </div>
          <Stars value={summary.average} size={20} className="mt-3" />
          <p className="mt-2 text-sm text-muted">Based on {summary.count} review{summary.count === 1 ? "" : "s"}</p>
          <ul className="mt-6 space-y-2">
            {([5, 4, 3, 2, 1] as const).map((n) => {
              const c = summary.distribution[n], pct = summary.count ? Math.round((c / summary.count) * 100) : 0;
              return (
                <li key={n} className="flex items-center gap-3 text-xs text-muted">
                  <span className="w-8 shrink-0">{n} ★</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ivory"><span className="block h-full bg-gold" style={{ width: `${pct}%` }} /></span>
                  <span className="w-8 shrink-0 text-right">{c}</span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <>
          <Stars value={0} size={22} />
          <p className="mt-4 font-serif text-2xl text-deep">No reviews yet</p>
          <p className="mt-2 text-sm leading-6 text-muted">Bought from us? Share your experience and help other customers choose.</p>
        </>
      )}
    </div>
  );
}

type ReviewItem = {
  id: string; name: string; city: string | null; rating: number; title: string | null; body: string; verified: boolean;
  reply: string | null; createdAt: Date; product?: { name: string; slug: string } | null;
};

export function ReviewList({ reviews, showProduct }: { reviews: ReviewItem[]; showProduct?: boolean }) {
  if (!reviews.length) return null;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {reviews.map((r) => (
        <li key={r.id} className="py-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Stars value={r.rating} size={15} />
            {r.title && <p className="font-medium text-deep">{r.title}</p>}
          </div>
          <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-ink/85">{r.body}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="font-medium uppercase tracking-[0.14em] text-deep">{r.name}</span>
            {r.city && <span>· {r.city}</span>}
            {r.verified && <span className="inline-flex items-center gap-1 text-aqua-teal"><BadgeCheck size={14} /> Verified buyer</span>}
            <span>· {r.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
            {showProduct && r.product && <Link href={`/product/${r.product.slug}`} className="underline-offset-4 hover:text-deep hover:underline">· {r.product.name}</Link>}
          </div>
          {r.reply && (
            <div className="mt-4 border-l-2 border-gold bg-ivory/60 px-4 py-3 text-sm leading-6 text-ink/80">
              <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-deep">Reply from Stay Tuned Boutique</p>{r.reply}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
