import "server-only";

/** Server-only auth helpers. Never import from Client Components. */

export function googleAuthConfigured(): boolean {
  const id =
    process.env.AUTH_GOOGLE_ID?.trim() ||
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    "";
  const secret =
    process.env.AUTH_GOOGLE_SECRET?.trim() ||
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    "";
  return id !== "" && secret !== "";
}

export function parseAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function adminAllowlistConfigured(): boolean {
  return parseAdminEmails().length > 0;
}

/** Google admin sign-in requires ADMIN_EMAILS; empty allowlist admits nobody. */
export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const allow = parseAdminEmails();
  if (allow.length === 0) return false;
  return allow.includes(normalized);
}
