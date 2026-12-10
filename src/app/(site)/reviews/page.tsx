import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ReviewList, ReviewSummaryCard } from "@/components/site/Reviews";
import { ReviewForm } from "@/components/site/ReviewForm";
import { getApprovedReviews, getReviewSummary } from "@/lib/reviews";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Customer Reviews",
  description: "Read what customers say about Stay Tuned Boutique, Madurai — fit, fabric and finishing — and share your own experience.",
  alternates: { canonical: "/reviews" },
};

export default async function ReviewsPage() {
  const [summary, reviews] = await Promise.all([getReviewSummary(), getApprovedReviews({ limit: 100 })]);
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
