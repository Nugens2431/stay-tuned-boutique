import Link from "next/link";
import Image from "next/image";
import { getStockedCategories as getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { HeaderClient } from "./HeaderClient";

export async function Header() {
  const [categories, settings] = await Promise.all([getCategories().catch(() => []), getSettings()]);
  const cats = categories.map((c) => ({ name: c.name, slug: c.slug }));
  return (
    <>
      {settings.announcement.enabled && settings.announcement.text && (
        <div className="bg-deep px-4 py-2 text-center text-[11px] tracking-[0.18em] text-ivory/90 uppercase">
          {settings.announcement.text}
        </div>
      )}
      <HeaderClient categories={cats}>
        <Link href="/" aria-label="Stay Tuned Boutique — home" className="block">
          <Image src="/brand/logo.png" alt="Stay Tuned Boutique" width={1096} height={802} priority
            className="h-14 w-auto transition-all duration-500 group-data-[scrolled=true]:h-11 lg:h-[72px] lg:group-data-[scrolled=true]:h-12" />
        </Link>
      </HeaderClient>
    </>
  );
}
