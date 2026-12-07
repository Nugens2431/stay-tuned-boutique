import Link from "next/link";
import Image from "next/image";
import { getStockedCategories as getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { HeaderClient } from "./HeaderClient";
import { OfferMarquee } from "./OfferMarquee";

export async function Header() {
  const [categories, settings] = await Promise.all([getCategories().catch(() => []), getSettings()]);
  const cats = categories.map((c) => ({ name: c.name, slug: c.slug }));
  return (
    <>
      {settings.announcement.enabled && (
        <OfferMarquee messages={settings.announcement.messages.length ? settings.announcement.messages : [settings.announcement.text]} />
      )}
      <HeaderClient categories={cats}>
        <Link href="/" aria-label="Stay Tuned Boutique — home" className="block shrink-0">
          <Image src="/brand/logo.png" alt="Stay Tuned Boutique" width={1096} height={802} priority
            className="h-12 w-auto transition-all duration-500 group-data-[scrolled=true]:h-10 sm:h-14 lg:h-[68px] lg:group-data-[scrolled=true]:h-12" />
        </Link>
      </HeaderClient>
    </>
  );
}
