import Link from "next/link";
import {
  adminAllowlistConfigured,
  demoAuthEnabled,
  googleAuthConfigured,
} from "@/lib/auth-config";
import { signInDemo, signInWithGoogle } from "@/app/actions/auth";

export const metadata = {
  title: "Entrar",
};

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function AdminLoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const googleOn = googleAuthConfigured();
  const allowlistOn = adminAllowlistConfigured();
  const demoOn = demoAuthEnabled();
  const googleSignInReady = googleOn && allowlistOn;

  return (
    <div className="relative flex min-h-full flex-1 flex-col items-center justify-center overflow-hidden px-6 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#d9ebe6_0%,transparent_50%),linear-gradient(180deg,#f7faf9,#e8f0ed)]"
      />

      <div className="relative z-10 w-full max-w-md">
        <Link
          href="/"
          className="text-sm font-medium text-ink-muted transition hover:text-brand"
        >
          ← Voltar ao anuário
        </Link>

        <h1 className="mt-8 font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
          Gestão do anuário
        </h1>
        <p className="mt-2 text-ink-muted">
          Acesso restrito a administradores da Paróquia São João Calábria.
        </p>

        {params.error && (
          <p className="mt-4 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
            Não foi possível entrar. Verifique se o e-mail está na lista de
            administradores (ADMIN_EMAILS).
          </p>
        )}

        <div className="mt-8 space-y-3">
          {googleSignInReady ? (
            <form action={signInWithGoogle}>
              <button
                type="submit"
                className="flex w-full items-center justify-center rounded-md bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-soft"
              >
                Entrar com Google
              </button>
            </form>
          ) : (
            <div className="rounded-md border border-accent/40 bg-[rgba(154,123,47,0.08)] px-4 py-3 text-sm text-ink">
              <p className="font-semibold text-accent">
                {!googleOn
                  ? "Google OAuth ainda não configurado"
                  : "Lista de administradores necessária"}
              </p>
              <p className="mt-1 text-ink-muted">
                {!googleOn
                  ? "Defina AUTH_SECRET, AUTH_GOOGLE_ID (ou GOOGLE_CLIENT_ID) e AUTH_GOOGLE_SECRET (ou GOOGLE_CLIENT_SECRET) nos segredos do app publicado."
                  : "Defina ADMIN_EMAILS nos segredos do app (e-mails separados por vírgula) antes de liberar o login com Google."}
              </p>
            </div>
          )}

          {demoOn && (
            <form action={signInDemo}>
              <button
                type="submit"
                className="flex w-full items-center justify-center rounded-md border border-line bg-white/80 px-4 py-3 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand"
              >
                Entrar em modo demonstração (amostra)
              </button>
            </form>
          )}
        </div>

        <ul className="mt-8 space-y-2 text-xs text-ink-muted">
          {demoOn ? (
            <li>
              · Modo demonstração usa o usuário{" "}
              <code className="rounded bg-paper-deep px-1">
                admin-demo@psjc.local
              </code>{" "}
              — apenas com banco local (sem DATABASE_URL).
            </li>
          ) : (
            <li>
              · Modo demonstração desligado neste ambiente (Postgres hospedado).
            </li>
          )}
          <li>
            · ADMIN_EMAILS:{" "}
            {allowlistOn
              ? "lista configurada (só esses e-mails entram)."
              : "obrigatório para login Google — nenhum administrador até configurar."}
          </li>
        </ul>
      </div>
    </div>
  );
}
