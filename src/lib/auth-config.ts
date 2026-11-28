/** Shared auth helpers (safe for client and server). */

export const DEMO_ADMIN_EMAIL = "admin-demo@psjc.local";
export const DEMO_ADMIN_NAME = "Administrador (amostra)";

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

/**
 * Demo credentials only when there is no hosted Postgres (local PGlite preview).
 * Published apps set DATABASE_URL and must not expose passwordless admin login.
 */
export function demoAuthEnabled(): boolean {
  return !(process.env.DATABASE_URL?.trim());
}

/**
 * Google (and other non-demo) sign-in requires ADMIN_EMAILS.
 * Demo user is allowed only when demo auth is enabled.
 */
export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const allow = parseAdminEmails();
  if (allow.length > 0) {
    return allow.includes(normalized);
  }
  return demoAuthEnabled() && normalized === DEMO_ADMIN_EMAIL;
}
