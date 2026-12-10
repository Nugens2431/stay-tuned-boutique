"use client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { addManualReview, deleteReview, saveReviewReply, setReviewStatus, toggleReviewFeatured } from "@/app/admin/actions/reviews";
import { btnDanger, btnPrimary, btnSecondary, inputCls } from "./ui";
import { cn } from "@/lib/utils";

export function ReviewRowActions({ id, status, featured }: { id: string; status: "pending" | "approved" | "hidden"; featured: boolean }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<void>) => start(() => fn());
  return (
    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
      {status !== "approved" && <button disabled={pending} onClick={() => run(() => setReviewStatus(id, "approved"))} className={btnPrimary}>Publish</button>}
      {status !== "hidden" && <button disabled={pending} onClick={() => run(() => setReviewStatus(id, "hidden"))} className={btnSecondary}>Hide</button>}
      {status === "approved" && (
        <button disabled={pending} onClick={() => run(() => toggleReviewFeatured(id, !featured))} className={btnSecondary}>
          {featured ? "Remove from homepage" : "Feature on homepage"}
        </button>
      )}
      <button disabled={pending} onClick={() => confirm("Delete this review permanently?") && run(() => deleteReview(id))} className={cn(btnDanger, "ml-auto")}>Delete</button>
    </div>
  );
}

export function ReplyForm({ id, reply }: { id: string; reply: string | null }) {
  const [open, setOpen] = useState(!!reply);
  const [state, action, pending] = useActionState(saveReviewReply, { error: "" });
  if (!open) return <button onClick={() => setOpen(true)} className="mt-3 text-xs font-medium text-aqua-teal hover:underline">+ Reply publicly</button>;
  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="id" value={id} />
      <textarea name="reply" defaultValue={reply ?? ""} rows={2} maxLength={1000} placeholder="Thank you so much! …" className={inputCls} />
      <div className="flex items-center gap-3">
        <button disabled={pending} className={btnSecondary}>{pending ? "Saving…" : "Save reply"}</button>
        {state.ok && <span className="text-xs text-emerald-700">{state.ok}</span>}
      </div>
    </form>
  );
}

export function ManualReviewForm({ products }: { products: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(addManualReview, { error: "" });
  const [rating, setRating] = useState(5);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) { ref.current?.reset(); setRating(5); } }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3">
      <input type="hidden" name="rating" value={rating} />
      <div className="flex items-center gap-1" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}>
            <Star size={24} strokeWidth={1.2} className={n <= rating ? "fill-gold text-gold" : "text-muted/60"} />
          </button>
        ))}
      </div>
      <input name="name" placeholder="Customer name *" className={inputCls} />
      <div className="grid grid-cols-2 gap-2">
        <input name="city" placeholder="City" className={inputCls} />
        <input name="phone" placeholder="Phone (private)" className={inputCls} />
      </div>
      <select name="source" defaultValue="whatsapp" className={inputCls}>
        <option value="whatsapp">From WhatsApp</option><option value="instagram">From Instagram</option>
        <option value="google">From Google</option><option value="in_store">In store</option><option value="website">Website</option>
      </select>
      <select name="productId" defaultValue="" className={inputCls}>
        <option value="">General (no specific product)</option>
        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <input name="title" placeholder="Title (optional)" className={inputCls} />
      <textarea name="body" rows={4} placeholder="The customer’s review, in their words *" className={inputCls} />
      <label className="flex items-start gap-2 text-xs leading-5 text-muted">
        <input type="checkbox" name="consent" className="mt-0.5 accent-deep" />
        This is a genuine review from this customer and they’re happy for it to be shown on the website.
      </label>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
      <button disabled={pending} className={cn(btnPrimary, "w-full")}>{pending ? "Adding…" : "Add review"}</button>
    </form>
  );
}
