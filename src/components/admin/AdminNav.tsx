"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, ShoppingBag, Package, FolderTree, Users, MessageSquare, Star, PenSquare, Settings, Menu, X, ExternalLink, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { logout } from "@/app/admin/login/actions";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, badge: "orders" },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare, badge: "enquiries" },
  { href: "/admin/reviews", label: "Reviews", icon: Star, badge: "reviews" },
  { href: "/admin/content", label: "Website content", icon: PenSquare },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const;

export function AdminNav({ user, counts }: { user: { name: string; email: string; role: string }; counts: { orders: number; enquiries: number; reviews: number } }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col bg-deep text-ivory">
      <div className="flex items-center justify-between px-6 py-6">
        <Link href="/admin"><Image src="/brand/logo-white.png" alt="Stay Tuned Boutique" width={982} height={783} className="h-16 w-auto" /></Link>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
      </div>
      <nav className="flex-1 space-y-0.5 px-3" aria-label="Admin">
        {NAV.map(({ href, label, icon: Icon, ...rest }) => {
          const badge = "badge" in rest ? counts[rest.badge] : 0;
          return (
            <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-normal transition",
              active(href) ? "bg-ivory/10 text-ivory" : "text-ivory/70 hover:bg-ivory/5 hover:text-ivory")}>
              <Icon size={18} strokeWidth={1.5} className={active(href) ? "text-gold" : ""} />
              <span className="flex-1">{label}</span>
              {badge > 0 && <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-semibold text-rich">{badge}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-ivory/10 p-4">
        <Link href="/" target="_blank" className="mb-3 flex items-center gap-2 px-2 text-xs text-ivory/70 hover:text-ivory"><ExternalLink size={14} /> View website</Link>
        <div className="flex items-center gap-3 px-2">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gold font-medium text-rich">{user.name.charAt(0).toUpperCase()}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm">{user.name}</p><p className="truncate text-[11px] capitalize text-ivory/50">{user.role}</p></div>
          <form action={logout}><button className="p-2 text-ivory/60 hover:text-ivory" aria-label="Sign out" title="Sign out"><LogOut size={16} /></button></form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="p-1 text-deep"><Menu size={22} /></button>
        <span className="font-serif text-xl text-deep">Admin</span>
        <span className="w-7" />
      </div>
      <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "visible" : "invisible")}>
        <div className={cn("absolute inset-0 bg-black/40 transition", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div className={cn("absolute inset-y-0 left-0 w-72 transition-transform duration-300", open ? "translate-x-0" : "-translate-x-full")}>{sidebar}</div>
      </div>
    </>
  );
}
