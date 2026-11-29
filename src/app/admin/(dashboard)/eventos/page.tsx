import {
  createEvento,
  deleteEvento,
  updateEvento,
} from "@/app/actions/conteudo";
import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import {
  dangerBtnClass,
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import {
  getEdicaoCorrente,
  listComunidades,
  listEventos,
  listSegmentos,
} from "@/lib/data";

export const metadata = { title: "Eventos" };
export const dynamic = "force-dynamic";

export default async function EventosPage() {
  const edicao = await getEdicaoCorrente();
  const [comunidades, segmentos, eventos] = await Promise.all([
    listComunidades(),
    listSegmentos(),
    edicao ? listEventos(edicao.id) : Promise.resolve([]),
  ]);

  return (
    <div>
      <AdminNav current="/admin/eventos" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
        Eventos
      </h1>
      <p className="mt-2 text-ink-muted">
        Calendário datado da edição {edicao?.ano ?? "—"}.
      </p>

      <section className="mt-8 rounded-lg border border-line bg-white/80 p-5">
        <h2 className="text-lg font-semibold text-ink">Novo evento</h2>
        <form action={createEvento} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className={`sm:col-span-2 ${labelClass}`}>
            Título
            <input name="titulo" required className={fieldClass} />
          </label>
          <label className={labelClass}>
            Data início
            <input name="data_inicio" type="date" required className={fieldClass} />
          </label>
          <label className={labelClass}>
            Data fim
            <input name="data_fim" type="date" className={fieldClass} />
          </label>
          <label className={labelClass}>
            Horário
            <input name="horario" required className={fieldClass} />
          </label>
          <label className={labelClass}>
            Local
            <input name="local" className={fieldClass} />
          </label>
          <label className={labelClass}>
            Comunidade
            <select name="comunidade_id" className={fieldClass} defaultValue="">
              <option value="">—</option>
              {comunidades.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Segmento
            <select name="segmento_id" className={fieldClass} defaultValue="">
              <option value="">—</option>
              {segmentos.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </label>
          <label className={`sm:col-span-2 ${labelClass}`}>
            Descrição
            <textarea name="descricao" rows={2} className={fieldClass} />
          </label>
          <label className={labelClass}>
            Ordem
            <input name="ordem" type="number" defaultValue={0} className={fieldClass} />
          </label>
          <div className="flex items-end">
            <button type="submit" className={primaryBtnClass}>
              Adicionar
            </button>
          </div>
        </form>
      </section>

      <section className="mt-10 space-y-4">
        {eventos.length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhum evento cadastrado.</p>
        ) : (
          eventos.map((evento) => (
            <details
              key={evento.id}
              className="rounded-lg border border-line bg-white/80 p-4"
            >
              <summary className="cursor-pointer font-medium text-ink">
                {evento.data_inicio} · {evento.titulo}
                {evento.horario ? ` · ${evento.horario}` : ""}
              </summary>
              <form action={updateEvento} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={evento.id} />
                <label className={`sm:col-span-2 ${labelClass}`}>
                  Título
                  <input
                    name="titulo"
                    required
                    defaultValue={evento.titulo}
                    className={fieldClass}
                  />
                </label>
                <label className={labelClass}>
                  Data início
                  <input
                    name="data_inicio"
                    type="date"
                    required
                    defaultValue={evento.data_inicio}
                    className={fieldClass}
                  />
                </label>
                <label className={labelClass}>
                  Data fim
                  <input
                    name="data_fim"
                    type="date"
                    defaultValue={evento.data_fim ?? ""}
                    className={fieldClass}
                  />
                </label>
                <label className={labelClass}>
                  Horário
                  <input
                    name="horario"
                    required
                    defaultValue={evento.horario}
                    className={fieldClass}
                  />
                </label>
                <label className={labelClass}>
                  Local
                  <input
                    name="local"
                    defaultValue={evento.local ?? ""}
                    className={fieldClass}
                  />
                </label>
                <label className={labelClass}>
                  Comunidade
                  <select
                    name="comunidade_id"
                    className={fieldClass}
                    defaultValue={evento.comunidade_id ?? ""}
                  >
                    <option value="">—</option>
                    {comunidades.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Segmento
                  <select
                    name="segmento_id"
                    className={fieldClass}
                    defaultValue={evento.segmento_id ?? ""}
                  >
                    <option value="">—</option>
                    {segmentos.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={`sm:col-span-2 ${labelClass}`}>
                  Descrição
                  <textarea
                    name="descricao"
                    rows={2}
                    defaultValue={evento.descricao ?? ""}
                    className={fieldClass}
                  />
                </label>
                <label className={labelClass}>
                  Ordem
                  <input
                    name="ordem"
                    type="number"
                    defaultValue={evento.ordem}
                    className={fieldClass}
                  />
                </label>
                <div className="flex items-end">
                  <button type="submit" className={secondaryBtnClass}>
                    Salvar
                  </button>
                </div>
              </form>
              <form action={deleteEvento} className="mt-3">
                <input type="hidden" name="id" value={evento.id} />
                <button type="submit" className={dangerBtnClass}>
                  Excluir
                </button>
              </form>
            </details>
          ))
        )}
      </section>
    </div>
  );
}
