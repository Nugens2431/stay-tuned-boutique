import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { Card, PageHeader, Badge, inputCls, btnSecondary } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/ActionForm";
import { changePassword, addStaff, toggleStaff, refreshSite } from "@/app/admin/actions/manage";
import { razorpayHealth } from "@/lib/razorpay";
import { sql } from "drizzle-orm";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const users = admin.role === "owner" ? await db.query.adminUsers.findMany({ orderBy: [asc(schema.adminUsers.createdAt)] }) : [];
  const integrations = [
    ["Database", !!process.env.DATABASE_URL], ["Razorpay payments", !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)],
    ["Razorpay webhook", !!process.env.RAZORPAY_WEBHOOK_SECRET], ["Image storage (Supabase)", !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)],
    ["Email notifications (Resend)", !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)],
  ] as const;

  const [pay, migrations] = await Promise.all([
    razorpayHealth(),
    db.execute(sql`select count(*)::int as n from drizzle.__drizzle_migrations`).then((r) => Number((r.rows[0] as { n: number }).n)).catch(() => -1),
  ]);

  return (
    <>
      <PageHeader title="Settings" description={`Signed in as ${admin.email}`} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Change password">
          <ActionForm action={changePassword} submitLabel="Update password">
            <div className="space-y-4">
              <label className="block"><span className="label">Current password</span><input name="current" type="password" required autoComplete="current-password" className={inputCls} /></label>
              <label className="block"><span className="label">New password (10+ characters)</span><input name="next" type="password" required minLength={10} autoComplete="new-password" className={inputCls} /></label>
              <label className="block"><span className="label">Confirm new password</span><input name="confirm" type="password" required autoComplete="new-password" className={inputCls} /></label>
            </div>
          </ActionForm>
        </Card>
        <Card title="System check">
          <ul className="divide-y divide-line text-sm">
            <li className="flex items-start justify-between gap-4 py-3">
              <span>Razorpay ({pay.mode} keys)<span className="block text-xs text-muted">{pay.detail}</span></span><Badge value={pay.ok ? "approved" : "failed"} />
            </li>
            <li className="flex items-center justify-between gap-4 py-3">
              <span>Database updates applied<span className="block text-xs text-muted">{migrations < 0 ? "Could not read migration history" : `${migrations} migrations`}</span></span><Badge value={migrations > 0 ? "approved" : "failed"} />
            </li>
          </ul>
          <form action={refreshSite} className="mt-4 flex items-center justify-between gap-4 border-t border-line pt-4">
            <p className="text-xs text-muted">Product or page showing old content, or “not found”, after an import? Refresh the website.</p>
            <button className={btnSecondary}>Refresh website</button>
          </form>
        </Card>
        <Card title="Integrations">
          <ul className="divide-y divide-line">
            {integrations.map(([label, ok]) => (
              <li key={label} className="flex items-center justify-between py-3 text-sm"><span>{label}</span><Badge value={ok ? "active" : "draft"} /></li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Configured through environment variables on the hosting server. “Draft” means not configured.</p>
        </Card>
        {admin.role === "owner" && (
          <>
            <Card title="Team access">
              <ul className="-my-2 divide-y divide-line">
                {users.map((u) => (
                  <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div><p className="font-medium text-deep">{u.name} <span className="ml-1 text-xs capitalize text-muted">{u.role}</span></p><p className="text-xs text-muted">{u.email} · {u.lastLoginAt ? `last login ${formatDateTime(u.lastLoginAt)}` : "never signed in"}</p></div>
                    {u.id === admin.id ? <span className="text-xs text-muted">You</span> : (
                      <form action={toggleStaff}><input type="hidden" name="id" value={u.id} /><button className={btnSecondary}>{u.isActive ? "Deactivate" : "Reactivate"}</button></form>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Add team member">
              <ActionForm action={addStaff} submitLabel="Give access">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block"><span className="label">Name</span><input name="name" required className={inputCls} /></label>
                  <label className="block"><span className="label">Email</span><input name="email" type="email" required className={inputCls} /></label>
                  <label className="block"><span className="label">Temporary password</span><input name="password" type="text" required minLength={10} className={inputCls} /></label>
                  <label className="block"><span className="label">Role</span><select name="role" className={inputCls}><option value="staff">Staff — manage orders, products, content</option><option value="owner">Owner — also manage team</option></select></label>
                </div>
              </ActionForm>
            </Card>
          </>
        )}
      </div>
    </>
  );
}
