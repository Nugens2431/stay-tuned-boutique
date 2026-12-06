import Link from "next/link";
import Image from "next/image";
import { asc, sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { PageHeader, Card, Badge, btnPrimary, btnDanger, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/ActionForm";
import { SingleImageField } from "@/components/admin/SingleImageField";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { saveCategory, deleteCategory } from "@/app/admin/actions/manage";

export const metadata = { title: "Categories" };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string }> }) {
  const sp = await searchParams;
  const rows = await db.select({
    c: schema.categories,
    n: sql<number>`(select count(*)::int from ${schema.products} where ${schema.products.categoryId} = ${schema.categories.id})`,
  }).from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.name));
  const editing = sp.edit && sp.edit !== "new" ? rows.find((r) => r.c.id === sp.edit)?.c : undefined;
  const showForm = sp.edit === "new" || editing;

  return (
    <>
      <PageHeader title="Categories" description={sp.saved ? "✓ Saved" : "Collections shown in the menu and on the homepage."}
        actions={<Link href="/admin/categories?edit=new" className={btnPrimary}><Plus size={16} /> Add category</Link>} />
      <div className={showForm ? "grid gap-6 xl:grid-cols-[1fr_420px]" : ""}>
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <ul className="divide-y divide-line">
            {rows.map(({ c, n }) => (
              <li key={c.id} className="flex items-center gap-4 px-4 py-3">
                <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded bg-ivory">{c.imageUrl && <Image src={c.imageUrl} alt="" fill sizes="48px" className="object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-deep">{c.name}</p>
                  <p className="text-xs text-muted">/collections/{c.slug} · {n} products</p>
                </div>
                {!c.isActive && <Badge value="draft" />}
                <Link href={`/admin/categories?edit=${c.id}`} className="text-sm text-aqua-teal hover:underline">Edit</Link>
              </li>
            ))}
            {rows.length === 0 && <li className="p-10 text-center text-sm text-muted">No categories yet.</li>}
          </ul>
        </div>
        {showForm && (
          <Card title={editing ? `Edit ${editing.name}` : "New category"} action={<Link href="/admin/categories" className="text-xs text-muted hover:underline">Close</Link>}>
            <ActionForm action={saveCategory} key={editing?.id ?? "new"}>
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <div className="space-y-4">
                <label className="block"><span className="label">Name *</span><input name="name" required defaultValue={editing?.name} className={inputCls} /></label>
                <label className="block"><span className="label">URL slug</span><input name="slug" defaultValue={editing?.slug} placeholder="auto from name" className={inputCls} /></label>
                <label className="block"><span className="label">Description</span><textarea name="description" rows={3} defaultValue={editing?.description ?? ""} className={inputCls} /></label>
                <div><span className="label">Image</span><SingleImageField name="imageUrl" defaultValue={editing?.imageUrl} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <label className="block"><span className="label">Sort order</span><input name="sortOrder" type="number" defaultValue={editing?.sortOrder ?? 0} className={inputCls} /></label>
                  <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} className="h-4 w-4 accent-deep" /> Visible</label>
                </div>
                <label className="block"><span className="label">SEO title</span><input name="seoTitle" maxLength={70} defaultValue={editing?.seoTitle ?? ""} className={inputCls} /></label>
                <label className="block"><span className="label">Meta description</span><textarea name="seoDescription" maxLength={170} rows={2} defaultValue={editing?.seoDescription ?? ""} className={inputCls} /></label>
              </div>
            </ActionForm>
            {editing && (
              <form action={deleteCategory} className="mt-4 border-t border-line pt-4"><input type="hidden" name="id" value={editing.id} />
                <ConfirmSubmit className={btnDanger} message="Delete this category? Its products will become uncategorised.">Delete category</ConfirmSubmit></form>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
