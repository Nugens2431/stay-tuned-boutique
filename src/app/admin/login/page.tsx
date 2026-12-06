import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const { next } = await searchParams;
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden items-center justify-center bg-deep lg:flex">
        <Image src="/brand/logo-white.png" alt="Stay Tuned Boutique" width={982} height={783} className="w-80" priority />
      </div>
      <div className="flex items-center justify-center bg-ivory-light px-6">
        <div className="w-full max-w-sm">
          <Image src="/brand/logo.png" alt="Stay Tuned Boutique" width={1096} height={802} className="mx-auto mb-8 w-40 lg:hidden" />
          <p className="eyebrow">Admin</p>
          <h1 className="mt-2 text-4xl">Welcome back</h1>
          <div className="gold-rule mb-8 mt-4" />
          <LoginForm next={next} />
        </div>
      </div>
    </main>
  );
}
