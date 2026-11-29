import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import {
  countByTipo,
  getEdicaoCorrente,
  getParoquia,
  listComunidades,
  listContatosDiretorio,
  listEventos,
  listGradesRecorrentes,
  listPaginasConteudo,
  listSegmentos,
  usingLocalDatabase,
} from "@/lib/data";

export const metadata = {
  title: "Painel",
};

export const dynamic = "force-dynamic";

const TIPO_LABEL: Record<string, string> = {
  conselho: "Conselhos",
  pastoral: "Pastorais",
  ministerio: "Ministérios",
  movimento: "Movimentos",
  obra: "Obra pontifícia",
  servico: "Serviços",
};

export default async function AdminDashboardPage() {
  const [paroquia, edicao, comunidades, segmentos, porTipo] = await Promise.all([
    getParoquia(),
    getEdicaoCorrente(),
    listComunidades(),
    listSegmentos(),
    countByTipo(),
  ]);
  const [contatos, grades, eventos, paginas] = edicao
    ? await Promise.all([
        listContatosDiretorio(edicao.id),
        listGradesRecorrentes(edicao.id),
        listEventos(edicao.id),
        listPaginasConteudo(edicao.id),
      ])
    : [[], [], [], []];

  return (
    <div className="space-y-10">
      <AdminNav current="/admin" />
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
          Painel da edição
        </h1>
        <p className="mt-2 text-ink-muted">
          Estrutura organizacional e conteúdo da edição corrente.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-white/80 p-5">
          <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
            Paróquia
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-xl text-ink">
            {paroquia?.nome ?? "—"}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-white/80 p-5">
          <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
            Edição
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-xl text-ink">
            {edicao ? `${edicao.ano} · ${edicao.status}` : "—"}
          </p>
          {edicao && (
            <p className="mt-1 text-sm text-ink-muted">{edicao.titulo}</p>
          )}
        </div>
        <div className="rounded-lg border border-line bg-white/80 p-5">
          <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
            Banco
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-xl text-ink">
            {usingLocalDatabase() ? "PGlite (local)" : "Postgres"}
          </p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-line bg-white/80 px-4 py-3">
          <p className="text-sm font-semibold text-brand">Diretório</p>
          <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
            {contatos.length}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-white/80 px-4 py-3">
          <p className="text-sm font-semibold text-brand">Grades</p>
          <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
            {grades.length}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-white/80 px-4 py-3">
          <p className="text-sm font-semibold text-brand">Eventos</p>
          <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
            {eventos.length}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-white/80 px-4 py-3">
          <p className="text-sm font-semibold text-brand">Páginas</p>
          <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
            {paginas.length}
          </p>
        </div>
      </section>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink">
          Comunidades ({comunidades.length})
        </h2>
        <ol className="mt-4 divide-y divide-line border-y border-line">
          {comunidades.map((c, i) => (
            <li
              key={c.id}
              className="flex items-baseline justify-between gap-4 py-3"
            >
              <span className="text-ink">
                <span className="mr-3 text-sm text-ink-muted">{i + 1}.</span>
                {c.nome}
              </span>
              <span className="text-xs text-ink-muted">{c.slug}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink">
          Segmentos ({segmentos.length})
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(TIPO_LABEL).map(([tipo, label]) => (
            <div
              key={tipo}
              className="rounded-lg border border-line bg-white/70 px-4 py-3"
            >
              <p className="text-sm font-semibold text-brand">{label}</p>
              <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
                {porTipo[tipo] ?? 0}
              </p>
            </div>
          ))}
        </div>
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-brand">
            Ver lista completa
          </summary>
          <ul className="mt-3 space-y-1 text-sm text-ink">
            {segmentos.map((s) => (
              <li key={s.id}>
                <span className="text-ink-muted">
                  {TIPO_LABEL[s.tipo] ?? s.tipo} ·
                </span>{" "}
                {s.nome}
                {s.somente_matriz ? " (só Matriz)" : ""}
              </li>
            ))}
          </ul>
        </details>
      </section>
    </div>
  );
}
