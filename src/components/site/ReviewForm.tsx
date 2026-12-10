"use client";
import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { submitReview, type FormState } from "@/app/(site)/actions";
import { cn } from "@/lib/utils";

const initial: FormState = { ok: false, message: "" };
const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function ReviewForm({ productSlug, productName }: { productSlug?: string; productName?: string }) {
  const [state, action, pending] = useActionState(submitReview, initial);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const err = (k: string) => state.errors?.[k] && <span className="mt-1 block text-xs text-danger">{state.errors[k]}</span>;
  const shown = hover || rating;

  if (state.ok) return (
    <div className="border border-gold/50 bg-ivory p-8 text-center" role="status">
      <p className="font-script text-4xl text-aqua-teal">Thank you</p>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-ink/80">{state.message}</p>
    </div>
  );

  return (
    <form action={action} className="space-y-5" noValidate>
      {productSlug && <input type="hidden" name="productSlug" value={productSlug} />}
      <input type="hidden" name="rating" value={rating || ""} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {productName && <p className="text-sm text-muted">Reviewing <span className="text-deep">{productName}</span></p>}

      <fieldset>
        <legend className="label">Your rating *</legend>
        <div className="mt-1 flex items-center gap-3">
          <div className="flex" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setRating(n)} onMouseEnter={() => setHover(n)}
                className="p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-aqua-teal">
                <Star size={30} strokeWidth={1.2} className={cn(n <= shown ? "fill-gold text-gold" : "fill-transparent text-muted/60")} />
              </button>
            ))}
          </div>
          <span className="text-sm text-muted">{LABELS[shown]}</span>
        </div>
        {err("rating")}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <label><span className="label">Name *</span><input name="name" required maxLength={60} autoComplete="name" className={cn("field", state.errors?.name && "border-danger")} />{err("name")}</label>
        <label><span className="label">City</span><input name="city" maxLength={60} autoComplete="address-level2" className="field" /></label>
        <label className="sm:col-span-2"><span className="label">Mobile number <span className="normal-case tracking-normal text-muted/70">(optional — shows “Verified buyer” if it matches your order; never published)</span></span>
          <input name="phone" inputMode="tel" autoComplete="tel" className={cn("field", state.errors?.phone && "border-danger")} />{err("phone")}</label>
        <label className="sm:col-span-2"><span className="label">Title</span><input name="title" maxLength={100} placeholder="Sum it up in a few words" className="field" /></label>
      </div>
      <label className="block"><span className="label">Your review *</span>
        <textarea name="body" required rows={5} maxLength={2000} placeholder="Fit, fabric, finishing, delivery — what did you like?" className={cn("field", state.errors?.body && "border-danger")} />{err("body")}</label>

      {state.message && !state.ok && <p className="text-sm text-danger" role="alert">{state.message}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">{pending ? "Sending…" : "Submit review"}</button>
      <p className="text-xs text-muted">Reviews are checked by our team before they appear.</p>
    </form>
  );
}
