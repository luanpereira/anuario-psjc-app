import Link from "next/link";
import { signInWithGoogle } from "@/app/actions/auth";

export const metadata = {
  title: "Entrar",
};

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function AdminLoginPage({ searchParams }: Props) {
  const params = await searchParams;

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
            Não foi possível entrar. Confirme se você tem permissão de gestão.
          </p>
        )}

        <div className="mt-8">
          <form action={signInWithGoogle}>
            <button
              type="submit"
              className="flex w-full items-center justify-center rounded-md bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-soft"
            >
              Entrar com Google
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
