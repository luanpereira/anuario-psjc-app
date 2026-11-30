"use client";

import { useMemo, useState } from "react";
import {
  deleteEvento,
  updateEvento,
} from "@/app/actions/conteudo";
import { EventoDataAssistente } from "@/app/admin/(dashboard)/EventoDataAssistente";
import type { EventoAgendaRef } from "@/app/admin/(dashboard)/calendar-shared";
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
  secondaryBtnClass,
} from "@/app/admin/(dashboard)/form-styles";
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
};

type FilterKind = "todos" | "conflito" | "possivel";

const PAGE_STEPS = [30, 60, 100, 200];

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
  const [filter, setFilter] = useState<FilterKind>("todos");
  const [pageSize, setPageSize] = useState(30);

  const filtered = useMemo(() => {
    const query = q.trim().toLocaleLowerCase("pt-BR");
    return eventos.filter((e) => {
      const status = conflictMap[e.id];
      if (filter === "conflito" && status?.nivel !== "conflito") return false;
      if (filter === "possivel" && status?.nivel !== "possivel") return false;
      if (!query) return true;
      return e.titulo.toLocaleLowerCase("pt-BR").includes(query);
    });
  }, [conflictMap, eventos, filter, q]);

  // Mais recentes primeiro (data_inicio desc, depois título)
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const da = a.data_inicio.slice(0, 10);
      const db = b.data_inicio.slice(0, 10);
      if (da !== db) return db.localeCompare(da);
      return a.titulo.localeCompare(b.titulo, "pt-BR");
    });
  }, [filtered]);

  const visible = sorted.slice(0, pageSize);
  const totalConflitos = eventos.filter(
    (e) => conflictMap[e.id]?.nivel === "conflito",
  ).length;
  const totalPossiveis = eventos.filter(
    (e) => conflictMap[e.id]?.nivel === "possivel",
  ).length;

  return (
    <section className="mt-10 space-y-4">
      <div className="rounded-lg border border-line bg-white/80 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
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
              value={filter}
              onChange={(e) => setFilter(e.target.value as FilterKind)}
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
            Exibir
            <select
              className={fieldClass}
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              {PAGE_STEPS.map((n) => (
                <option key={n} value={n}>
                  Últimos {n}
                </option>
              ))}
              <option value={sorted.length || 30}>
                Todos filtrados ({sorted.length})
              </option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          Mostrando {visible.length} de {sorted.length} filtrados ·{" "}
          {eventos.length} no total da edição
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-ink-muted">Nenhum evento encontrado.</p>
      ) : (
        visible.map((evento) => {
          const horario = formatHorarioRange(
            evento.horario,
            evento.horario_fim,
          );
          const status = conflictMap[evento.id];
          const border =
            status?.nivel === "conflito"
              ? "border-conflict/50 bg-conflict/5"
              : status?.nivel === "possivel"
                ? "border-possible/40 bg-possible/5"
                : "border-line bg-white/80";

          return (
            <details
              key={evento.id}
              className={`rounded-lg border p-4 ${border}`}
            >
              <summary className="cursor-pointer font-medium text-ink">
                {evento.data_inicio} · {evento.titulo}
                {horario ? ` · ${horario}` : ""}
                {status?.nivel === "conflito" ? (
                  <span className="ml-2 text-xs font-semibold text-conflict">
                    Conflito
                  </span>
                ) : null}
                {status?.nivel === "possivel" ? (
                  <span className="ml-2 text-xs font-semibold text-possible">
                    Possível conflito
                  </span>
                ) : null}
              </summary>

              {status?.nivel && status.detalhes.length > 0 ? (
                <div
                  className={`mt-3 rounded-md border px-3 py-2 text-sm ${
                    status.nivel === "conflito"
                      ? "border-conflict/30 text-conflict"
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
                    Excluir
                  </button>
                </form>
              )}
            </details>
          );
        })
      )}

      {visible.length < sorted.length ? (
        <button
          type="button"
          className={secondaryBtnClass}
          onClick={() =>
            setPageSize((n) => {
              const next = PAGE_STEPS.find((s) => s > n);
              return next ?? sorted.length;
            })
          }
        >
          Mostrar mais
        </button>
      ) : null}
    </section>
  );
}
