import type { Metadata } from "next";
import { CheckoutForm } from "@/components/site/CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="container-x py-12 lg:py-16">
      <h1 className="mb-10 text-center text-5xl">Checkout</h1>
      <CheckoutForm />
    </div>
  );
}
