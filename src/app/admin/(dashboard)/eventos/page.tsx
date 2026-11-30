import { createEvento } from "@/app/actions/conteudo";
import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import { EventoDataAssistente } from "@/app/admin/(dashboard)/EventoDataAssistente";
import { EventosLista } from "@/app/admin/(dashboard)/EventosLista";
import {
  ComunidadeSelect,
  HomologadoBanner,
  HorarioRangeInputs,
  LocalInput,
  SegmentoSelect,
  TituloEventoInput,
} from "@/app/admin/(dashboard)/fields";
import {
  fieldClass,
  labelClass,
  primaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import {
  listComunidades,
  listEventos,
  listLocaisSugeridos,
  listSegmentos,
} from "@/lib/data";
import { getEdicaoTrabalho } from "@/lib/edicao-context";
import {
  analyzeEventConflicts,
  type EventoConflitoStatus,
} from "@/lib/event-conflicts";

export const metadata = { title: "Eventos" };
export const dynamic = "force-dynamic";

export default async function EventosPage() {
  const edicao = await getEdicaoTrabalho();
  const locked = edicao?.status === "homologado";
  const [comunidades, segmentos, eventos, locais] = await Promise.all([
    listComunidades(),
    listSegmentos(),
    edicao ? listEventos(edicao.id) : Promise.resolve([]),
    listLocaisSugeridos(),
  ]);

  const conflictAnalysis = analyzeEventConflicts(
    eventos.map((e) => ({
      id: e.id,
      titulo: e.titulo,
      data_inicio: e.data_inicio,
      data_fim: e.data_fim,
      horario: e.horario,
      horario_fim: e.horario_fim,
      local: e.local,
    })),
    locais,
  );

  const conflictMap: Record<string, EventoConflitoStatus> = {};
  for (const [id, status] of conflictAnalysis) {
    conflictMap[id] = status;
  }

  const agenda = eventos.map((e) => ({
    id: e.id,
    titulo: e.titulo,
    data_inicio: e.data_inicio,
    data_fim: e.data_fim,
    horario: e.horario,
    local: e.local,
    conflitoNivel: conflictAnalysis.get(e.id)?.nivel ?? null,
  }));

  const hard = eventos.filter(
    (e) => conflictAnalysis.get(e.id)?.nivel === "conflito",
  ).length;
  const soft = eventos.filter(
    (e) => conflictAnalysis.get(e.id)?.nivel === "possivel",
  ).length;

  return (
    <div>
      <AdminNav current="/admin/eventos" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
        Eventos
      </h1>
      <p className="mt-2 text-ink-muted">
        Calendário datado da edição {edicao?.ano ?? "—"}.
      </p>
      <HomologadoBanner show={locked} />

      {(hard > 0 || soft > 0) && (
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          {hard > 0 && (
            <span className="rounded-md border border-conflict/30 bg-conflict/5 px-3 py-1.5 font-medium text-conflict">
              {hard} com conflito (data + horário + local)
            </span>
          )}
          {soft > 0 && (
            <span className="rounded-md border border-possible/30 bg-possible/5 px-3 py-1.5 font-medium text-possible">
              {soft} com possível conflito
            </span>
          )}
        </div>
      )}

      <section className="mt-8 rounded-lg border border-line bg-white/80 p-5">
        <h2 className="text-lg font-semibold text-ink">Novo evento</h2>
        <form action={createEvento} className="mt-4 grid gap-3 sm:grid-cols-2">
          <fieldset disabled={locked} className="contents">
            <div className="sm:col-span-2">
              <TituloEventoInput listId="titulos-novo-evento" />
            </div>
            <EventoDataAssistente eventos={agenda} disabled={locked} />
            <HorarioRangeInputs required />
            <LocalInput suggestions={locais} listId="locais-novo-evento" />
            <ComunidadeSelect
              comunidades={comunidades}
              emptyLabel="Paroquial"
            />
            <SegmentoSelect segmentos={segmentos} />
            <label className={`sm:col-span-2 ${labelClass}`}>
              Descrição
              <textarea name="descricao" rows={2} className={fieldClass} />
            </label>
            <label className={labelClass}>
              Ordem
              <input
                name="ordem"
                type="number"
                defaultValue={0}
                className={fieldClass}
              />
            </label>
            <div className="flex items-end">
              <button type="submit" className={primaryBtnClass}>
                Adicionar
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <EventosLista
        eventos={eventos.map((e) => ({
          id: e.id,
          titulo: e.titulo,
          descricao: e.descricao,
          data_inicio: e.data_inicio,
          data_fim: e.data_fim,
          horario: e.horario,
          horario_fim: e.horario_fim,
          local: e.local,
          comunidade_id: e.comunidade_id,
          segmento_id: e.segmento_id,
          ordem: e.ordem,
        }))}
        agenda={agenda}
        conflictMap={conflictMap}
        comunidades={comunidades}
        segmentos={segmentos}
        locais={locais}
        locked={locked}
      />
    </div>
  );
}
