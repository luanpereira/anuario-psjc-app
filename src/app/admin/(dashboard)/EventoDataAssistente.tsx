"use client";

import { useMemo, useState } from "react";
import { fieldClass, labelClass } from "@/app/admin/(dashboard)/form-styles";

export type EventoAgendaRef = {
  id: string;
  titulo: string;
  data_inicio: string;
  data_fim: string | null;
};

function isFeriado(titulo: string): boolean {
  return /^feriado\b/i.test(titulo.trim());
}

function dateOnly(value: string): string {
  return value.slice(0, 10);
}

function coversDate(evento: EventoAgendaRef, day: string): boolean {
  const start = dateOnly(evento.data_inicio);
  const end = evento.data_fim ? dateOnly(evento.data_fim) : start;
  return day >= start && day <= end;
}

function ReminderList({
  day,
  items,
}: {
  day: string;
  items: EventoAgendaRef[];
}) {
  if (!day || items.length === 0) return null;

  const feriados = items.filter((e) => isFeriado(e.titulo));
  const outros = items.filter((e) => !isFeriado(e.titulo));

  return (
    <div className="mt-2 space-y-2" role="status" aria-live="polite">
      {feriados.length > 0 && (
        <div className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          <p className="font-semibold">
            Lembrete · feriado nesta data ({day})
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {feriados.map((e) => (
              <li key={e.id}>{e.titulo}</li>
            ))}
          </ul>
        </div>
      )}
      {outros.length > 0 && (
        <div className="rounded-md border border-line bg-ink-muted/5 px-3 py-2 text-sm text-ink-muted">
          <p className="font-semibold text-ink">
            Lembrete · já há evento nesta data ({day})
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {outros.map((e) => (
              <li key={e.id}>{e.titulo}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function EventoDataAssistente({
  eventos,
  excludeId,
  defaultInicio = "",
  defaultFim = "",
  disabled = false,
}: {
  eventos: EventoAgendaRef[];
  excludeId?: string;
  defaultInicio?: string;
  defaultFim?: string;
  disabled?: boolean;
}) {
  const [inicio, setInicio] = useState(defaultInicio.slice(0, 10));
  const [fim, setFim] = useState((defaultFim ?? "").slice(0, 10));

  const agenda = useMemo(
    () => eventos.filter((e) => e.id !== excludeId),
    [eventos, excludeId],
  );

  const noInicio = useMemo(
    () => (inicio ? agenda.filter((e) => coversDate(e, inicio)) : []),
    [agenda, inicio],
  );
  const noFim = useMemo(
    () =>
      fim && fim !== inicio
        ? agenda.filter((e) => coversDate(e, fim))
        : [],
    [agenda, fim, inicio],
  );

  return (
    <div className="contents">
      <div>
        <label className={labelClass}>
          Data início
          <input
            name="data_inicio"
            type="date"
            required
            disabled={disabled}
            className={fieldClass}
            value={inicio}
            onChange={(event) => setInicio(event.target.value)}
          />
        </label>
        <ReminderList day={inicio} items={noInicio} />
      </div>
      <div>
        <label className={labelClass}>
          Data fim
          <input
            name="data_fim"
            type="date"
            disabled={disabled}
            className={fieldClass}
            value={fim}
            onChange={(event) => setFim(event.target.value)}
          />
        </label>
        <ReminderList day={fim} items={noFim} />
      </div>
    </div>
  );
}
