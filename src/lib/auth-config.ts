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

/**
 * Com ADMIN_EMAILS: só e-mails listados.
 * Sem ADMIN_EMAILS (fundação/dev): qualquer sign-in Google ou o usuário demo.
 * Em produção pública, defina ADMIN_EMAILS.
 */
export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const allow = parseAdminEmails();
  if (allow.length > 0) {
    return allow.includes(normalized);
  }
  return true;
}

export function adminAllowlistConfigured(): boolean {
  return parseAdminEmails().length > 0;
}
