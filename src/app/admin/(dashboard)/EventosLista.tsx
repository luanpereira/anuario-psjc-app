"use client";

import { useMemo, useState } from "react";
import {
  deleteEvento,
  updateEvento,
} from "@/app/actions/conteudo";
import { EventoDataAssistente } from "@/app/admin/(dashboard)/EventoDataAssistente";
import {
  formatBrMesCurto,
  formatMesAno,
  mesKeyFromDate,
  type EventoAgendaRef,
} from "@/app/admin/(dashboard)/calendar-shared";
import { EventoNovoModal } from "@/app/admin/(dashboard)/EventoNovoModal";
import {
  ComunidadeSelect,
  HorarioRangeInputs,
  LocalInput,
  SegmentoSelect,
  TituloEventoInput,
} from "@/app/admin/(dashboard)/fields";
import {
  dangerBtnClass,
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
import { RevisaoToggle } from "@/app/admin/(dashboard)/RevisaoToggle";
import { formatHorarioRange } from "@/lib/catalog";
import type { EventoConflitoStatus } from "@/lib/event-conflicts";

type EventoRow = {
  id: string;
  titulo: string;
  descricao: string | null;
  data_inicio: string;
  data_fim: string | null;
  horario: string;
  horario_fim: string;
  local: string | null;
  comunidade_id: string | null;
  segmento_id: string | null;
  ordem: number;
  revisado_em: string | null;
  revisado_por: string | null;
};

type SituacaoFilter = "todos" | "conflito" | "possivel";
type RevisaoFilter = "todos" | "revisados" | "nao_revisados";

type DiaGrupo = {
  data: string;
  label: string;
  eventos: EventoRow[];
  conflitos: number;
  possiveis: number;
  naoRevisados: number;
};

type MesGrupo = {
  mes: string;
  label: string;
  dias: DiaGrupo[];
  eventosCount: number;
};

const PAGE_STEPS = [3, 6, 12];

function resumoDia(grupo: DiaGrupo): string {
  const n = grupo.eventos.length;
  const partes = [`${n} evento${n === 1 ? "" : "s"}`];
  if (grupo.naoRevisados > 0) {
    partes.push(
      `${grupo.naoRevisados} não revisado${grupo.naoRevisados === 1 ? "" : "s"}`,
    );
  }
  return partes.join(" · ");
}

function buildDiaGrupos(
  filtered: EventoRow[],
  conflictMap: Record<string, EventoConflitoStatus>,
): DiaGrupo[] {
  const byDate = new Map<string, EventoRow[]>();
  for (const e of filtered) {
    const key = e.data_inicio.slice(0, 10);
    const list = byDate.get(key);
    if (list) list.push(e);
    else byDate.set(key, [e]);
  }

  const orderedDates = [...byDate.keys()].sort((a, b) => a.localeCompare(b));
  return orderedDates.map((data): DiaGrupo => {
    const itens = [...(byDate.get(data) ?? [])].sort((a, b) => {
      const ha = a.horario || "99:99";
      const hb = b.horario || "99:99";
      if (ha !== hb) return ha.localeCompare(hb);
      return a.titulo.localeCompare(b.titulo, "pt-BR");
    });
    return {
      data,
      label: formatBrMesCurto(data),
      eventos: itens,
      conflitos: itens.filter(
        (e) => conflictMap[e.id]?.nivel === "conflito",
      ).length,
      possiveis: itens.filter(
        (e) => conflictMap[e.id]?.nivel === "possivel",
      ).length,
      naoRevisados: itens.filter((e) => !e.revisado_em).length,
    };
  });
}

function renderDiaGrupo(
  grupo: DiaGrupo,
  cardProps: {
    agenda: EventoAgendaRef[];
    conflictMap: Record<string, EventoConflitoStatus>;
    comunidades: { id: string; nome: string }[];
    segmentos: { id: string; nome: string }[];
    locais: string[];
    locked: boolean;
    onFocusDate: (data: string) => void;
  },
) {
  if (grupo.eventos.length === 1) {
    return (
      <EventoCard
        key={grupo.eventos[0].id}
        evento={grupo.eventos[0]}
        showDateInSummary
        {...cardProps}
      />
    );
  }

  const diaBorder =
    grupo.conflitos > 0
      ? "border-danger/40 bg-danger/5"
      : grupo.possiveis > 0
        ? "border-possible/30 bg-possible/5"
        : grupo.naoRevisados > 0
          ? "border-pending-review/35 bg-pending-review/5"
          : "border-line bg-white/80";

  return (
    <details
      key={grupo.data}
      className={`rounded-lg border p-4 ${diaBorder}`}
      onToggle={(e) => {
        if (e.currentTarget !== e.target) return;
        if ((e.currentTarget as HTMLDetailsElement).open) {
          cardProps.onFocusDate(grupo.data);
        }
      }}
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 font-medium text-ink [&::-webkit-details-marker]:hidden">
        <span className="tabular-nums">{grupo.label}</span>
        <span className="text-sm font-normal text-ink-muted">
          {resumoDia(grupo)}
        </span>
        {grupo.conflitos > 0 ? (
          <span className="rounded-md border border-danger/30 bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger">
            Conflito
            {grupo.conflitos > 1 ? ` (${grupo.conflitos})` : ""}
          </span>
        ) : null}
        {grupo.possiveis > 0 && grupo.conflitos === 0 ? (
          <span className="rounded-md border border-possible/30 bg-possible/10 px-2 py-0.5 text-xs font-semibold text-possible">
            Possível conflito
            {grupo.possiveis > 1 ? ` (${grupo.possiveis})` : ""}
          </span>
        ) : null}
      </summary>

      <div className="mt-4 space-y-3 border-t border-line/70 pt-4">
        {grupo.eventos.map((evento) => (
          <EventoCard
            key={evento.id}
            evento={evento}
            showDateInSummary={false}
            {...cardProps}
          />
        ))}
      </div>
    </details>
  );
}

function EventoCard({
  evento,
  agenda,
  conflictMap,
  comunidades,
  segmentos,
  locais,
  locked,
  showDateInSummary,
  onFocusDate,
}: {
  evento: EventoRow;
  agenda: EventoAgendaRef[];
  conflictMap: Record<string, EventoConflitoStatus>;
  comunidades: { id: string; nome: string }[];
  segmentos: { id: string; nome: string }[];
  locais: string[];
  locked: boolean;
  showDateInSummary: boolean;
  onFocusDate?: (data: string) => void;
}) {
  const horario = formatHorarioRange(evento.horario, evento.horario_fim);
  const status = conflictMap[evento.id];
  const revisado = Boolean(evento.revisado_em);
  const border =
    status?.nivel === "conflito"
      ? "border-danger/50 bg-danger/5"
      : status?.nivel === "possivel"
        ? "border-possible/40 bg-possible/5"
        : revisado
          ? "border-line bg-white/90"
          : "border-pending-review/40 bg-pending-review/5";
  const dataYmd = evento.data_inicio.slice(0, 10);
  const dataLabel = formatBrMesCurto(dataYmd);

  return (
    <details
      className={`rounded-lg border p-3 ${border}`}
      onToggle={(e) => {
        if (e.currentTarget !== e.target) return;
        if ((e.currentTarget as HTMLDetailsElement).open) {
          onFocusDate?.(dataYmd);
        }
      }}
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
        <span>
          {showDateInSummary ? (
            <span className="tabular-nums">{dataLabel}</span>
          ) : null}
          {showDateInSummary ? " · " : null}
          {horario ? `${horario} · ` : ""}
          {evento.titulo}
          {evento.local ? (
            <span className="font-normal text-ink-muted">
              {" "}
              · {evento.local}
            </span>
          ) : null}
          {status?.nivel === "conflito" ? (
            <span className="ml-2 text-xs font-semibold text-danger">
              Conflito
            </span>
          ) : null}
          {status?.nivel === "possivel" ? (
            <span className="ml-2 text-xs font-semibold text-possible">
              Possível conflito
            </span>
          ) : null}
          {!revisado ? (
            <span className="ml-2 text-xs font-semibold text-pending-review">
              Não revisado
            </span>
          ) : null}
        </span>
        <RevisaoToggle
          id={evento.id}
          tipo="evento"
          revisado={revisado}
          revisadoPor={evento.revisado_por}
          disabled={locked}
        />
      </summary>

      {status?.nivel && status.detalhes.length > 0 ? (
        <div
          className={`mt-3 rounded-md border px-3 py-2 text-sm ${
            status.nivel === "conflito"
              ? "border-danger/30 text-danger"
              : "border-possible/30 text-possible"
          }`}
        >
          <p className="font-semibold">
            {status.nivel === "conflito"
              ? "Conflito com:"
              : "Possível conflito com:"}
          </p>
          <ul className="mt-1 list-disc pl-4">
            {status.detalhes.map((d) => (
              <li key={d.comId}>
                {d.comTitulo}{" "}
                <span className="text-xs opacity-80">
                  ({d.dimsComparadas.join(", ")})
                </span>
              </li>
            ))}
          </ul>
          {(status.sugestoes.datas.length > 0 ||
            status.sugestoes.horarios.length > 0 ||
            status.sugestoes.locais.length > 0) && (
            <div className="mt-2 space-y-1 text-ink">
              <p className="font-semibold text-ink">Sugestões livres:</p>
              {status.sugestoes.datas.length > 0 && (
                <p className="text-xs">
                  Datas: {status.sugestoes.datas.join(", ")}
                </p>
              )}
              {status.sugestoes.horarios.length > 0 && (
                <p className="text-xs">
                  Horários: {status.sugestoes.horarios.join(", ")}
                </p>
              )}
              {status.sugestoes.locais.length > 0 && (
                <p className="text-xs">
                  Locais: {status.sugestoes.locais.join(", ")}
                </p>
              )}
            </div>
          )}
        </div>
      ) : null}

      <form
        action={updateEvento}
        className="mt-4 grid gap-3 sm:grid-cols-2"
      >
        <fieldset disabled={locked} className="contents">
          <input type="hidden" name="id" value={evento.id} />
          <div className="sm:col-span-2">
            <TituloEventoInput
              defaultValue={evento.titulo}
              listId={`titulos-evento-${evento.id}`}
            />
          </div>
          <EventoDataAssistente
            eventos={agenda}
            excludeId={evento.id}
            defaultInicio={evento.data_inicio}
            defaultFim={evento.data_fim ?? ""}
            disabled={locked}
          />
          <HorarioRangeInputs
            inicioDefault={evento.horario}
            fimDefault={evento.horario_fim}
            required
          />
          <LocalInput
            defaultValue={evento.local ?? ""}
            suggestions={locais}
            listId={`locais-evento-${evento.id}`}
          />
          <ComunidadeSelect
            comunidades={comunidades}
            defaultValue={evento.comunidade_id ?? ""}
            emptyLabel="Paroquial"
          />
          <SegmentoSelect
            segmentos={segmentos}
            defaultValue={evento.segmento_id ?? ""}
          />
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
        </fieldset>
      </form>
      {!locked && (
        <form action={deleteEvento} className="mt-3">
          <input type="hidden" name="id" value={evento.id} />
          <button type="submit" className={dangerBtnClass}>
            Arquivar
          </button>
        </form>
      )}
    </details>
  );
}

export function EventosLista({
  eventos,
  agenda,
  conflictMap,
  comunidades,
  segmentos,
  locais,
  locked,
}: {
  eventos: EventoRow[];
  agenda: EventoAgendaRef[];
  conflictMap: Record<string, EventoConflitoStatus>;
  comunidades: { id: string; nome: string }[];
  segmentos: { id: string; nome: string }[];
  locais: string[];
  locked: boolean;
}) {
  const [q, setQ] = useState("");
  const [situacao, setSituacao] = useState<SituacaoFilter>("todos");
  const [revisao, setRevisao] = useState<RevisaoFilter>("todos");
  const [mes, setMes] = useState<string>("todos");
  const [pageSize, setPageSize] = useState(3);
  const [modalOpen, setModalOpen] = useState(false);
  const [anchorDate, setAnchorDate] = useState("");

  const mesesDisponiveis = useMemo(() => {
    const set = new Set<string>();
    for (const e of eventos) set.add(mesKeyFromDate(e.data_inicio));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [eventos]);

  const filtered = useMemo(() => {
    const query = q.trim().toLocaleLowerCase("pt-BR");
    return eventos.filter((e) => {
      const status = conflictMap[e.id];
      if (situacao === "conflito" && status?.nivel !== "conflito") return false;
      if (situacao === "possivel" && status?.nivel !== "possivel") return false;
      if (revisao === "revisados" && !e.revisado_em) return false;
      if (revisao === "nao_revisados" && e.revisado_em) return false;
      if (mes !== "todos" && mesKeyFromDate(e.data_inicio) !== mes) return false;
      if (!query) return true;
      return e.titulo.toLocaleLowerCase("pt-BR").includes(query);
    });
  }, [conflictMap, eventos, mes, q, revisao, situacao]);

  const gruposMes = useMemo(() => {
    const dias = buildDiaGrupos(filtered, conflictMap);
    const byMes = new Map<string, DiaGrupo[]>();
    for (const dia of dias) {
      const key = mesKeyFromDate(dia.data);
      const list = byMes.get(key);
      if (list) list.push(dia);
      else byMes.set(key, [dia]);
    }
    return [...byMes.keys()]
      .sort((a, b) => a.localeCompare(b))
      .map(
        (m): MesGrupo => ({
          mes: m,
          label: formatMesAno(m),
          dias: byMes.get(m) ?? [],
          eventosCount: (byMes.get(m) ?? []).reduce(
            (n, d) => n + d.eventos.length,
            0,
          ),
        }),
      );
  }, [conflictMap, filtered]);

  const visibleMeses = gruposMes.slice(0, pageSize);
  const totalConflitos = eventos.filter(
    (e) => conflictMap[e.id]?.nivel === "conflito",
  ).length;
  const totalPossiveis = eventos.filter(
    (e) => conflictMap[e.id]?.nivel === "possivel",
  ).length;
  const totalRevisados = eventos.filter((e) => e.revisado_em).length;
  const totalNaoRevisados = eventos.filter((e) => !e.revisado_em).length;
  const eventosVisiveis = visibleMeses.reduce(
    (n, g) => n + g.eventosCount,
    0,
  );

  const defaultInicio =
    anchorDate || visibleMeses[0]?.dias[0]?.data || "";

  const cardProps = {
    agenda,
    conflictMap,
    comunidades,
    segmentos,
    locais,
    locked,
    onFocusDate: setAnchorDate,
  };

  return (
    <section className="mt-10 space-y-4">
      <div className="rounded-lg border border-line bg-white/80 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className={labelClass}>
            Pesquisar por nome
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={fieldClass}
              placeholder="Buscar em todos os eventos…"
            />
          </label>
          <label className={labelClass}>
            Situação
            <select
              className={fieldClass}
              value={situacao}
              onChange={(e) => setSituacao(e.target.value as SituacaoFilter)}
            >
              <option value="todos">Todos os eventos</option>
              <option value="conflito">
                Com conflitos ({totalConflitos})
              </option>
              <option value="possivel">
                Com possíveis conflitos ({totalPossiveis})
              </option>
            </select>
          </label>
          <label className={labelClass}>
            Revisão
            <select
              className={fieldClass}
              value={revisao}
              onChange={(e) => setRevisao(e.target.value as RevisaoFilter)}
            >
              <option value="todos">Todos</option>
              <option value="revisados">
                Revisados ({totalRevisados})
              </option>
              <option value="nao_revisados">
                Não revisados ({totalNaoRevisados})
              </option>
            </select>
          </label>
          <label className={labelClass}>
            Mês
            <select
              className={fieldClass}
              value={mes}
              onChange={(e) => {
                setMes(e.target.value);
                setPageSize(3);
              }}
            >
              <option value="todos">Todos os meses</option>
              {mesesDisponiveis.map((m) => (
                <option key={m} value={m}>
                  {formatMesAno(m)}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Exibir meses
            <select
              className={fieldClass}
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              {PAGE_STEPS.map((n) => (
                <option key={n} value={n}>
                  Primeiros {n} meses
                </option>
              ))}
              <option value={gruposMes.length || 3}>
                Todos os meses ({gruposMes.length})
              </option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          {visibleMeses.length} mês{visibleMeses.length === 1 ? "" : "es"} ·{" "}
          {eventosVisiveis} evento{eventosVisiveis === 1 ? "" : "s"} ·{" "}
          {gruposMes.length} mês{gruposMes.length === 1 ? "" : "es"} filtrado
          {gruposMes.length === 1 ? "" : "s"} · {eventos.length} no total
        </p>
      </div>

      {visibleMeses.length === 0 ? (
        <p className="text-sm text-ink-muted">Nenhum evento encontrado.</p>
      ) : (
        visibleMeses.map((grupoMes) => (
          <div key={grupoMes.mes} className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
              {grupoMes.label} ({grupoMes.eventosCount})
            </h2>
            <div className="space-y-3">
              {grupoMes.dias.map((dia) => renderDiaGrupo(dia, cardProps))}
            </div>
          </div>
        ))
      )}

      {visibleMeses.length < gruposMes.length ? (
        <button
          type="button"
          className={secondaryBtnClass}
          onClick={() =>
            setPageSize((n) => {
              const next = PAGE_STEPS.find((s) => s > n);
              return next ?? gruposMes.length;
            })
          }
        >
          Mostrar mais meses
        </button>
      ) : null}

      {!locked ? (
        <button
          type="button"
          className={`${primaryBtnClass} fixed bottom-6 right-6 z-40 shadow-lg`}
          onClick={() => setModalOpen(true)}
        >
          + Novo evento
        </button>
      ) : null}

      <EventoNovoModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultInicio={defaultInicio}
        agenda={agenda}
        comunidades={comunidades}
        segmentos={segmentos}
        locais={locais}
        locked={locked}
      />
    </section>
  );
}
