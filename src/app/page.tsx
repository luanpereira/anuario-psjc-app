import Link from "next/link";
import {
  formatHorarioRange,
  formatRegraLabel,
  gradeTipoLabel,
  parseRegraTokens,
} from "@/lib/catalog";
import {
  formatContatoNome,
  formatContatoTelefones,
  getParoquia,
  listComunidades,
  listContatosDiretorio,
  listEventos,
  listGradesRecorrentes,
  listPaginasPublicas,
  usingLocalDatabase,
} from "@/lib/data";
import { getEdicaoPublica } from "@/lib/edicao-context";

// Consulta o banco em runtime (migrações rodam depois do `next build` no host).
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [paroquia, edicao, comunidades] = await Promise.all([
    getParoquia(),
    getEdicaoPublica(),
    listComunidades(),
  ]);

  const [contatos, grades, eventos, paginas] = edicao
    ? await Promise.all([
        listContatosDiretorio(edicao.id),
        listGradesRecorrentes(edicao.id),
        listEventos(edicao.id),
        listPaginasPublicas(edicao.id),
      ])
    : [[], [], [], []];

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

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 pb-20 pt-8">
        <p className="animate-fade-up text-sm font-semibold tracking-[0.14em] text-accent uppercase">
          {paroquia?.nome ?? "Paróquia São João Calábria"}
        </p>
        <h1 className="animate-fade-up-delay mt-4 max-w-3xl font-[family-name:var(--font-display)] text-4xl leading-tight font-semibold text-ink sm:text-5xl md:text-6xl">
          Anuário Assembleia Paroquial
          {edicao ? ` ${edicao.ano}` : ""}
        </h1>
        <p className="animate-fade-up-delay-2 mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">
          Consulta pública da edição corrente — estrutura, calendário e
          conteúdo pastoral em uma única fonte.
        </p>

        <div className="animate-fade-up-delay-2 mt-10 flex flex-wrap items-center gap-4">
          {edicao ? (
            <span className="inline-flex items-center gap-2 rounded-md border border-line bg-white/70 px-3 py-1.5 text-sm text-ink">
              <span className="h-2 w-2 rounded-full bg-brand-soft" />
              Edição {edicao.ano} · Homologada
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-md border border-line bg-white/70 px-3 py-1.5 text-sm text-ink-muted">
              Nenhuma edição publicada no momento
            </span>
          )}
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
            As oito comunidades da paróquia.
          </p>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {comunidades.map((c) => (
              <li key={c.id} className="border-b border-line/60 py-2 text-ink">
                {c.nome}
              </li>
            ))}
          </ul>
        </section>

        {contatos.length > 0 && (
          <section className="mt-12 border-t border-line/80 pt-8">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink">
              Diretório
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Contatos e coordenações da edição.
            </p>
            <ul className="mt-5 space-y-3">
              {contatos.map((c) => (
                <li key={c.id} className="border-b border-line/60 py-2 text-ink">
                  <p className="font-medium">{formatContatoNome(c)}</p>
                  <p className="text-sm text-ink-muted">
                    {[
                      c.papel,
                      formatContatoTelefones(c),
                      c.comunidade_nome ?? "Paroquial",
                      c.segmento_nome,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {grades.length > 0 && (
          <section className="mt-12 border-t border-line/80 pt-8">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink">
              Grades
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Missas e reuniões recorrentes.
            </p>
            <ul className="mt-5 space-y-3">
              {grades.map((g) => {
                const regra =
                  formatRegraLabel(parseRegraTokens(g.regra)) || g.regra;
                const horario = formatHorarioRange(g.horario, g.horario_fim);
                return (
                  <li
                    key={g.id}
                    className="border-b border-line/60 py-2 text-ink"
                  >
                    <p className="font-medium">
                      {gradeTipoLabel(g.tipo)} · {g.titulo}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {[
                        regra,
                        horario,
                        g.local,
                        g.comunidade_nome ?? "Paroquial",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {eventos.length > 0 && (
          <section className="mt-12 border-t border-line/80 pt-8">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink">
              Eventos
            </h2>
            <p className="mt-1 text-sm text-ink-muted">Calendário da edição.</p>
            <ul className="mt-5 space-y-3">
              {eventos.map((e) => (
                <li key={e.id} className="border-b border-line/60 py-2 text-ink">
                  <p className="font-medium">
                    {e.data_inicio}
                    {e.data_fim && e.data_fim !== e.data_inicio
                      ? ` – ${e.data_fim}`
                      : ""}{" "}
                    · {e.titulo}
                  </p>
                  <p className="text-sm text-ink-muted">
                    {[
                      formatHorarioRange(e.horario, e.horario_fim),
                      e.local,
                      e.comunidade_nome ?? "Paroquial",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {paginas.length > 0 && (
          <section className="mt-12 border-t border-line/80 pt-8">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink">
              Conteúdo
            </h2>
            <div className="mt-5 space-y-8">
              {paginas.map((p) => (
                <article key={p.id}>
                  <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-ink">
                    {p.titulo}
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-ink-muted">
                    {p.corpo}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
