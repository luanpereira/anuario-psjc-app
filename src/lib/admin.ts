import "server-only";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAllowedAdminEmail } from "@/lib/auth-config";
import { sql } from "@/lib/db";

/** Ensure the caller is an active allowlisted admin. */
export async function requireAdmin() {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase() ?? null;
  if (!email || !isAllowedAdminEmail(email)) {
    redirect("/admin/login?error=AccessDenied");
  }
  const rows = await sql<{ ativo: boolean }>(
    `select ativo from usuario where email = $1 limit 1`,
    [email],
  );
  if (!rows[0]?.ativo) {
    redirect("/admin/login?error=AccessDenied");
  }
  return session;
}

export function emptyToNull(value: FormDataEntryValue | null): string | null {
  if (value == null) return null;
  const text = String(value).trim();
  return text === "" ? null : text;
}

export function formInt(value: FormDataEntryValue | null, fallback = 0): number {
  const n = Number(String(value ?? "").trim());
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}
