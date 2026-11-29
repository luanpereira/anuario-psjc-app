import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { signOutAction } from "@/app/actions/auth";
import {
  adminAllowlistConfigured,
  isAllowedAdminEmail,
} from "@/lib/auth-config";
import { sql } from "@/lib/db";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/login");
  }

  const email = session.user.email?.toLowerCase() ?? null;
  if (!isAllowedAdminEmail(email)) {
    redirect("/admin/login?error=AccessDenied");
  }

  let ativo = false;
  try {
    const rows = await sql<{ ativo: boolean }>(
      `select ativo from usuario where email = $1 limit 1`,
      [email],
    );
    ativo = Boolean(rows[0]?.ativo);
  } catch (error) {
    console.error("admin usuario lookup failed", error);
    redirect("/admin/login?error=AccessDenied");
  }
  if (!ativo) {
    redirect("/admin/login?error=AccessDenied");
  }

  const allowlistOn = adminAllowlistConfigured();

  return (
    <div className="min-h-full flex flex-1 flex-col bg-[linear-gradient(180deg,#f7faf9_0%,#eef3f1_100%)]">
      <header className="border-b border-line bg-white/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <Link
              href="/admin"
              className="font-[family-name:var(--font-display)] text-lg font-semibold text-brand"
            >
              Gestão · Anuário PSJC
            </Link>
            <p className="text-xs text-ink-muted">
              {session.user.name ?? session.user.email}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm text-ink-muted transition hover:text-brand"
            >
              Ver site
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink transition hover:border-brand hover:text-brand"
              >
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      {!allowlistOn && (
        <div className="border-b border-accent/30 bg-[rgba(154,123,47,0.1)] px-6 py-2 text-center text-xs text-ink">
          ADMIN_EMAILS não está definido — login Google permanece bloqueado até
          a lista de gestores ser configurada nos segredos do app.
        </div>
      )}

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">{children}</main>
    </div>
  );
}
