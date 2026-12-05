"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CalendarioMes } from "@/app/admin/(dashboard)/CalendarioMes";
import {
  formatBr,
  isDiaEspecial,
  isFeriado,
  isPontoFacultativo,
  parseYmd,
  type EventoAgendaRef,
} from "@/app/admin/(dashboard)/calendar-shared";
import { fieldClass, labelClass } from "@/app/admin/(dashboard)/form-styles";

export type { EventoAgendaRef };

function coversDate(evento: EventoAgendaRef, day: string): boolean {
  const start = evento.data_inicio.slice(0, 10);
  const end = evento.data_fim ? evento.data_fim.slice(0, 10) : start;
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
  const pontosFacultativos = items.filter((e) =>
    isPontoFacultativo(e.titulo),
  );
  const conflitos = items.filter((e) => e.conflitoNivel === "conflito");
  const possiveis = items.filter(
    (e) => e.conflitoNivel === "possivel" && !isDiaEspecial(e.titulo),
  );
  const outros = items.filter(
    (e) =>
      !isDiaEspecial(e.titulo) &&
      e.conflitoNivel !== "conflito" &&
      e.conflitoNivel !== "possivel",
  );

  return (
    <div className="mt-2 space-y-2" role="status" aria-live="polite">
      {conflitos.length > 0 && (
        <div className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          <p className="font-semibold">Conflito nesta data ({day})</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {conflitos.map((e) => (
              <li key={e.id}>{e.titulo}</li>
            ))}
          </ul>
        </div>
      )}
      {possiveis.length > 0 && (
        <div className="rounded-md border border-possible/30 bg-possible/5 px-3 py-2 text-sm text-possible">
          <p className="font-semibold">Possível conflito nesta data ({day})</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {possiveis.map((e) => (
              <li key={e.id}>{e.titulo}</li>
            ))}
          </ul>
        </div>
      )}
      {feriados.length > 0 && (
        <div className="rounded-md border border-line bg-ink-muted/5 px-3 py-2 text-sm text-ink-muted">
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
      {pontosFacultativos.length > 0 && (
        <div className="rounded-md border border-line bg-ink-muted/5 px-3 py-2 text-sm text-ink-muted">
          <p className="font-semibold">
            Lembrete · ponto facultativo nesta data ({day})
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {pontosFacultativos.map((e) => (
              <li key={e.id}>{e.titulo}</li>
            ))}
          </ul>
        </div>
      )}
      {outros.length > 0 && (
        <div className="rounded-md border border-event/30 bg-event/5 px-3 py-2 text-sm text-event">
          <p className="font-semibold">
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

function CalendarPicker({
  value,
  onChange,
  agenda,
  disabled,
}: {
  value: string;
  onChange: (ymd: string) => void;
  agenda: EventoAgendaRef[];
  disabled?: boolean;
}) {
  const parsed = parseYmd(value);
  const initial = parsed ?? {
    y: new Date().getFullYear(),
    m: new Date().getMonth(),
    d: new Date().getDate(),
  };
  const [open, setOpen] = useState(false);
  const [viewY, setViewY] = useState(initial.y);
  const [viewM, setViewM] = useState(initial.m);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const p = parseYmd(value);
    if (p) {
      setViewY(p.y);
      setViewM(p.m);
    }
  }, [value]);

  function shiftMonth(delta: number) {
    const date = new Date(viewY, viewM + delta, 1);
    setViewY(date.getFullYear());
    setViewM(date.getMonth());
  }

  return (
    <div ref={rootRef} className="relative mt-1">
      <button
        type="button"
        disabled={disabled}
        className={`${fieldClass} flex items-center justify-between text-left`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span>{formatBr(value)}</span>
        <span className="text-ink-muted" aria-hidden>
          ▾
        </span>
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label="Calendário"
          className="absolute z-20 mt-2 w-[19.5rem] rounded-lg border border-line bg-white p-2 shadow-lg"
        >
          <div className="mb-1 flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              className="rounded-md px-2 py-1 text-sm text-ink hover:bg-brand/10"
              onClick={() => shiftMonth(-1)}
              aria-label="Mês anterior"
            >
              ‹
            </button>
            <button
              type="button"
              className="rounded-md px-2 py-1 text-sm text-ink hover:bg-brand/10"
              onClick={() => shiftMonth(1)}
              aria-label="Próximo mês"
            >
              ›
            </button>
          </div>
          <CalendarioMes
            year={viewY}
            monthIndex={viewM}
            agenda={agenda}
            selected={value}
            interactive
            onSelect={(next) => {
              onChange(next);
              setOpen(false);
            }}
            showLegend
          />
          {value ? (
            <button
              type="button"
              className="mt-2 px-1 text-xs font-medium text-brand hover:underline"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Limpar data
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function DateField({
  name,
  label,
  required,
  value,
  onChange,
  agenda,
  disabled,
}: {
  name: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (ymd: string) => void;
  agenda: EventoAgendaRef[];
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label className={labelClass} htmlFor={id}>
        {label}
      </label>
      <input type="hidden" name={name} value={value} required={required} />
      <CalendarPicker
        value={value}
        onChange={onChange}
        agenda={agenda}
        disabled={disabled}
      />
      <span id={id} className="sr-only">
        {label}
      </span>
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
        <DateField
          name="data_inicio"
          label="Data início"
          required
          value={inicio}
          onChange={setInicio}
          agenda={agenda}
          disabled={disabled}
        />
        <ReminderList day={inicio} items={noInicio} />
      </div>
      <div>
        <DateField
          name="data_fim"
          label="Data fim"
          value={fim}
          onChange={setFim}
          agenda={agenda}
          disabled={disabled}
        />
        <ReminderList day={fim} items={noFim} />
      </div>
    </div>
  );
}
