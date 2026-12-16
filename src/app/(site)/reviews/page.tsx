import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ReviewList, ReviewSummaryCard } from "@/components/site/Reviews";
import { ReviewForm } from "@/components/site/ReviewForm";
import { getApprovedReviews, getReviewSummary } from "@/lib/reviews";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Customer Reviews",
  description: "Read what customers say about Stay Tuned Boutique, Madurai — fit, fabric and finishing — and share your own experience.",
  alternates: { canonical: "/reviews" },
};

export default async function ReviewsPage() {
  const [summary, reviews, s] = await Promise.all([getReviewSummary(), getApprovedReviews({ limit: 100 }), getSettings()]);
  return (
    <div className="container-x py-10 lg:py-14">
      <Breadcrumbs items={[{ name: "Reviews" }]} />
      <header className="py-10 text-center lg:py-14">
        <p className="eyebrow">Kind words</p>
        <h1 className="mt-3 text-5xl sm:text-6xl">Customer reviews</h1>
        <div className="gold-rule mx-auto mt-5" />
      </header>

      <div className="grid gap-12 lg:grid-cols-[360px_1fr] lg:gap-16">
        <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
          <ReviewSummaryCard summary={summary} />
          <a href="#write" className="btn-outline w-full">Write a review</a>
          {s.social.googleReview && (
            <div className="border border-line bg-white p-5 text-center">
              <p className="text-sm text-muted">Shopped with us? A Google review helps other women in Madurai find us.</p>
              <a href={s.social.googleReview} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 w-full">Review us on Google</a>
              {s.social.googleBusiness && <a href={s.social.googleBusiness} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-[11px] uppercase tracking-[0.18em] text-aqua-teal hover:text-deep">See our Google reviews</a>}
            </div>
          )}
        </aside>

        <div>
          {reviews.length ? <ReviewList reviews={reviews} showProduct /> : (
            <p className="border-y border-line py-10 text-center text-sm text-muted">Reviews from our customers will appear here.</p>
          )}
          <section id="write" className="mt-16 scroll-mt-28">
            <h2 className="text-3xl">Share your experience</h2>
            <p className="mt-2 text-sm text-muted">Tell us about the fit, fabric, finishing and delivery.</p>
            <div className="mt-8"><ReviewForm /></div>
          </section>
        </div>
      </div>
    </div>
  );
}
