"use client";
import { useActionState, useRef, useEffect } from "react";
import { submitEnquiry, type FormState } from "@/app/(site)/actions";
import { MeasurementFields } from "./MeasurementFields";
import { cn } from "@/lib/utils";

const initial: FormState = { ok: false, message: "" };

export function EnquiryForm({ variant, productSlug, productName }: { variant: "general" | "custom_order"; productSlug?: string; productName?: string }) {
  const [state, action, pending] = useActionState(submitEnquiry, initial);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  const err = (k: string) => state.errors?.[k] && <span className="mt-1 block text-xs text-danger">{state.errors[k]}</span>;
  const isCustom = variant === "custom_order";

  if (state.ok) return (
    <div className="border border-gold/50 bg-ivory p-10 text-center" role="status">
      <p className="font-script text-4xl text-aqua-teal">Thank you</p>
      <p className="mx-auto mt-4 max-w-md text-[15px] leading-7 text-ink/80">{state.message}</p>
    </div>
  );

  return (
    <form ref={ref} action={action} className="space-y-6" noValidate>
      <input type="hidden" name="type" value={productSlug ? "product" : variant} />
      {productSlug && <input type="hidden" name="productSlug" value={productSlug} />}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {productName && <p className="bg-mist/60 px-4 py-3 text-sm text-deep">Enquiring about: <b className="font-medium">{productName}</b></p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="label">Name *</span><input name="name" required autoComplete="name" className={cn("field", state.errors?.name && "border-danger")} />{err("name")}</label>
        <label><span className="label">Mobile / WhatsApp *</span><input name="phone" required inputMode="tel" autoComplete="tel" className={cn("field", state.errors?.phone && "border-danger")} />{err("phone")}</label>
        <label className={isCustom ? "" : "sm:col-span-2"}><span className="label">Email</span><input name="email" type="email" autoComplete="email" className="field" />{err("email")}</label>
        {isCustom ? (
          <label><span className="label">Garment type</span>
            <select name="garmentType" className="field" defaultValue="">
              <option value="">Select</option>
              {["Maxi dress", "Kurti", "Anarkali", "Embroidered dress", "Suit set", "Lehenga / sharara set", "Other"].map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
        ) : (
          <label className="sm:col-span-2"><span className="label">Subject</span><input name="subject" className="field" /></label>
        )}
      </div>

      {isCustom && (
        <div className="grid gap-4 sm:grid-cols-3">
          <label><span className="label">Occasion</span><input name="occasion" placeholder="Wedding, festival…" className="field" /></label>
          <label><span className="label">Budget</span>
            <select name="budget" className="field" defaultValue="">
              <option value="">Select</option>
              {["Under ₹3,000", "₹3,000 – ₹6,000", "₹6,000 – ₹12,000", "Above ₹12,000"].map((b) => <option key={b}>{b}</option>)}
            </select>
          </label>
          <label><span className="label">Needed by</span><input name="requiredBy" type="date" className="field" /></label>
        </div>
      )}

      <label className="block"><span className="label">{isCustom ? "Describe your design *" : "Message *"}</span>
        <textarea name="message" required rows={5} maxLength={3000} className={cn("field", state.errors?.message && "border-danger")}
          placeholder={isCustom ? "Colour, fabric, neckline, sleeves, embroidery, fit — anything you have in mind." : "How can we help?"} />{err("message")}
      </label>

      {isCustom && (
        <>
          <label className="block"><span className="label">Reference images (up to 3)</span>
            <input name="references" type="file" accept="image/jpeg,image/png,image/webp" multiple
              className="block w-full text-sm text-muted file:mr-4 file:border-0 file:bg-deep file:px-5 file:py-3 file:text-[11px] file:uppercase file:tracking-[0.18em] file:text-ivory" />
            <span className="mt-1 block text-xs text-muted">JPG, PNG or WebP, max 6 MB each.</span>
          </label>
          <details className="border border-line bg-white p-5">
            <summary className="cursor-pointer font-serif text-xl text-deep">Add your measurements (optional)</summary>
            <div className="mt-5"><MeasurementFields namePrefix="m_" /></div>
          </details>
        </>
      )}

      {state.message && !state.ok && <p role="alert" className="text-sm text-danger">{state.message}</p>}
      <button disabled={pending} className="btn-primary w-full sm:w-auto">{pending ? "Sending…" : isCustom ? "Send custom order request" : "Send message"}</button>
    </form>
  );
}
