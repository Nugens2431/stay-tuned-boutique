import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-ivory-light px-6 text-center">
      <div>
        <p className="font-script text-6xl text-aqua-teal">Oops</p>
        <h1 className="mt-4 text-4xl">This page has wandered off</h1>
        <div className="gold-rule mx-auto mt-5" />
        <div className="mt-8 flex justify-center gap-3"><Link href="/" className="btn-primary">Go home</Link><Link href="/shop" className="btn-outline">Shop</Link></div>
      </div>
    </main>
  );
}
