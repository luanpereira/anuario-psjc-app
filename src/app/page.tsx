import Link from "next/link";
import {
  getEdicaoCorrente,
  getParoquia,
  listComunidades,
  usingLocalDatabase,
} from "@/lib/data";

// Consulta o banco em runtime (migrações rodam depois do `next build` no host).
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [paroquia, edicao, comunidades] = await Promise.all([
    getParoquia(),
    getEdicaoCorrente(),
    listComunidades(),
  ]);

  const statusLabel =
    edicao?.status === "publicado" ? "Publicada" : "Em rascunho";

  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,#d7e8e3_0%,transparent_55%),radial-gradient(ellipse_at_90%_0%,#e8e0c8_0%,transparent_40%),linear-gradient(165deg,#f7faf9_0%,#e8f0ed_45%,#dfeae6_100%)]"
      />
      <div
        aria-hidden
        className="hero-glow pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(154,123,47,0.22),transparent_70%)]"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <p className="text-sm font-semibold tracking-[0.08em] text-brand uppercase">
          PSJC
        </p>
        <Link
          href="/admin/login"
          className="text-sm font-medium text-ink-muted transition hover:text-brand"
        >
          Área de gestão
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pb-20 pt-8">
        <p className="animate-fade-up text-sm font-semibold tracking-[0.14em] text-accent uppercase">
          {paroquia?.nome ?? "Paróquia São João Calábria"}
        </p>
        <h1 className="animate-fade-up-delay mt-4 max-w-3xl font-[family-name:var(--font-display)] text-4xl leading-tight font-semibold text-ink sm:text-5xl md:text-6xl">
          Anuário Assembleia Paroquial
          {edicao ? ` ${edicao.ano}` : ""}
        </h1>
        <p className="animate-fade-up-delay-2 mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">
          Consulta pública da edição corrente — estrutura, calendário e
          conteúdo pastoral em uma única fonte. Esta é a fundação do site;
          as seções completas chegam nas próximas fases.
        </p>

        <div className="animate-fade-up-delay-2 mt-10 flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 rounded-md border border-line bg-white/70 px-3 py-1.5 text-sm text-ink">
            <span
              className={`h-2 w-2 rounded-full ${edicao?.status === "publicado" ? "bg-brand-soft" : "bg-accent"}`}
            />
            Edição {edicao?.ano ?? "—"} · {statusLabel}
          </span>
          <Link
            href="/admin/login"
            className="inline-flex items-center justify-center rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-soft"
          >
            Entrar na gestão
          </Link>
        </div>

        {usingLocalDatabase() && (
          <p className="mt-6 text-xs text-ink-muted">
            Dados de amostra locais (PGlite) — o app publicado usa Postgres.
          </p>
        )}

        <section className="mt-16 border-t border-line/80 pt-8">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink">
            Comunidades
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            As oito comunidades da paróquia (seed da fundação).
          </p>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {comunidades.map((c) => (
              <li
                key={c.id}
                className="border-b border-line/60 py-2 text-ink"
              >
                {c.nome}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
