import { PageHeader } from "@/components/admin/ui";
import { ContentForm } from "@/components/admin/ContentForm";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Website content" };

export default async function ContentPage() {
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Website content" description="Edit homepage banners, brand story, contact details, shipping and SEO — no code needed." />
      <ContentForm initial={s} />
    </>
  );
}
