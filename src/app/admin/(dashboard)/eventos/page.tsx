import { AdminNav } from "@/app/admin/(dashboard)/AdminNav";
import { EventosLista } from "@/app/admin/(dashboard)/EventosLista";
import { HomologadoBanner } from "@/app/admin/(dashboard)/fields";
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
  const revisados = eventos.filter((e) => e.revisado_em).length;

  return (
    <div>
      <AdminNav current="/admin/eventos" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-ink">
        Eventos
      </h1>
      <p className="mt-2 text-ink-muted">
        Calendário datado da edição {edicao?.ano ?? "—"}. Use o botão{" "}
        <span className="font-medium text-ink">+ Novo evento</span> para
        criar sem sair da navegação.
      </p>
      <p className="mt-1 text-sm text-ink-muted">
        Revisão: {revisados}/{eventos.length} confirmados
        {eventos.length - revisados > 0 ? (
          <span className="text-pending-review">
            {" "}
            · {eventos.length - revisados} pendente(s)
          </span>
        ) : null}
      </p>
      <HomologadoBanner show={locked} />

      {(hard > 0 || soft > 0) && (
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          {hard > 0 && (
            <span className="rounded-md border border-danger/30 bg-danger/5 px-3 py-1.5 font-medium text-danger">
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
          revisado_em: e.revisado_em,
          revisado_por: e.revisado_por,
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
