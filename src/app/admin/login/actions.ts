"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { createSession, destroySession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export async function login(_: { error: string }, fd: FormData) {
  if (!(await rateLimit("admin-login", 8, 15 * 60_000))) return { error: "Too many attempts. Try again in 15 minutes." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const user = email ? await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.email, email) }) : undefined;
  // Always run bcrypt so timing doesn't reveal whether the email exists.
  const ok = await bcrypt.compare(password, user?.passwordHash ?? "$2b$12$6hEZPzTs04Fh5SFYU7G5/.GXy0GSfISYpcWMj/8hknpJ8g5eFKBSu");
  if (!user || !ok || !user.isActive) return { error: "Incorrect email or password." };
  await db.update(schema.adminUsers).set({ lastLoginAt: new Date() }).where(eq(schema.adminUsers.id, user.id));
  await createSession({ sub: user.id, email: user.email, name: user.name, role: user.role });
  const next = String(fd.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
