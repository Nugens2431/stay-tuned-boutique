import type { Metadata } from "next";
import { CartView } from "@/components/site/CartView";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container-x py-12 lg:py-16">
      <h1 className="mb-10 text-center text-5xl">Your bag</h1>
      <CartView />
    </div>
  );
}
