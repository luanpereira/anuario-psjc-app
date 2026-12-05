import Link from "next/link";
import { AuthJsForm } from "@/components/auth-js-form";

export const metadata = {
  title: "Entrar",
};

type Props = {
  searchParams: Promise<{ error?: string }>;
};

function loginErrorMessage(error?: string): string | null {
  if (!error) return null;
  switch (error) {
    case "AccessDenied":
      return "Não foi possível entrar. Seu e-mail não está autorizado para gestão (ADMIN_EMAILS).";
    case "Configuration":
      return "Login indisponível por configuração do servidor. Verifique AUTH_SECRET e as credenciais Google.";
    case "OAuthCallback":
    case "Callback":
    case "OAuthAccountNotLinked":
      return "Falha ao concluir o login com Google. Confira o redirect URI e tente de novo.";
    default:
      return "Não foi possível entrar. Confirme se você tem permissão de gestão.";
  }
}

export default async function AdminLoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const errorMessage = loginErrorMessage(params.error);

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

        {errorMessage && (
          <p className="mt-4 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
            {errorMessage}
          </p>
        )}

        <div className="mt-8">
          <AuthJsForm
            action="/api/auth/signin/google"
            callbackUrl="/admin"
            buttonClassName="flex w-full items-center justify-center rounded-md bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-soft disabled:cursor-wait disabled:opacity-70"
          >
            Entrar com Google
          </AuthJsForm>
        </div>
      </div>
    </div>
  );
}
