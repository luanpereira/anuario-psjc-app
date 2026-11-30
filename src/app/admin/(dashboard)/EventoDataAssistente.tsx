"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fieldClass, labelClass } from "@/app/admin/(dashboard)/form-styles";

export type EventoAgendaRef = {
  id: string;
  titulo: string;
  data_inicio: string;
  data_fim: string | null;
};

type DayKind = "feriado" | "evento" | "misto" | null;

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function isFeriado(titulo: string): boolean {
  return /^feriado\b/i.test(titulo.trim());
}

function dateOnly(value: string): string {
  return value.slice(0, 10);
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function parseYmd(value: string): { y: number; m: number; d: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  return { y, m: m - 1, d };
}

function formatBr(value: string): string {
  const p = parseYmd(value);
  if (!p) return "Selecionar data";
  return `${pad(p.d)}/${pad(p.m + 1)}/${p.y}`;
}

function coversDate(evento: EventoAgendaRef, day: string): boolean {
  const start = dateOnly(evento.data_inicio);
  const end = evento.data_fim ? dateOnly(evento.data_fim) : start;
  return day >= start && day <= end;
}

function dayKind(items: EventoAgendaRef[]): DayKind {
  if (items.length === 0) return null;
  const hasFeriado = items.some((e) => isFeriado(e.titulo));
  const hasOutro = items.some((e) => !isFeriado(e.titulo));
  if (hasFeriado && hasOutro) return "misto";
  if (hasFeriado) return "feriado";
  return "evento";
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

function DayButton({
  ymd,
  label,
  kind,
  selected,
  today,
  outside,
  summary,
  onSelect,
}: {
  ymd: string;
  label: number;
  kind: DayKind;
  selected: boolean;
  today: boolean;
  outside: boolean;
  summary: string[];
  onSelect: (ymd: string) => void;
}) {
  const [tip, setTip] = useState(false);
  const base =
    "relative flex h-9 w-9 items-center justify-center rounded-md text-sm transition";
  let tone = "text-ink hover:bg-brand/10";
  if (outside) tone = "text-ink-muted/40 hover:bg-ink-muted/5";
  if (kind === "feriado") {
    tone = outside
      ? "bg-danger/10 text-danger/50"
      : "bg-danger/15 font-semibold text-danger hover:bg-danger/25";
  } else if (kind === "evento") {
    tone = outside
      ? "bg-ink-muted/5 text-ink-muted/50"
      : "bg-ink-muted/10 font-medium text-ink hover:bg-ink-muted/20";
  } else if (kind === "misto") {
    tone = outside
      ? "bg-danger/10 text-danger/50"
      : "bg-danger/20 font-semibold text-danger hover:bg-danger/30";
  }
  if (selected) {
    tone =
      kind === "feriado" || kind === "misto"
        ? "bg-danger font-semibold text-white hover:bg-danger"
        : "bg-brand font-semibold text-white hover:bg-brand";
  } else if (today) {
    tone += " ring-1 ring-brand/40";
  }

  return (
    <button
      type="button"
      className={`${base} ${tone}`}
      onClick={() => onSelect(ymd)}
      onMouseEnter={() => summary.length > 0 && setTip(true)}
      onMouseLeave={() => setTip(false)}
      onFocus={() => summary.length > 0 && setTip(true)}
      onBlur={() => setTip(false)}
      aria-label={
        summary.length
          ? `${ymd}: ${summary.join("; ")}`
          : ymd
      }
    >
      {label}
      {kind && !selected ? (
        <span
          className={`absolute bottom-1 h-1 w-1 rounded-full ${
            kind === "evento" ? "bg-ink-muted" : "bg-danger"
          }`}
          aria-hidden
        />
      ) : null}
      {tip && summary.length > 0 ? (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-30 w-52 -translate-x-1/2 rounded-md border border-line bg-white px-2.5 py-2 text-left text-xs leading-snug text-ink shadow-md"
        >
          <span className="mb-1 block font-semibold text-ink-muted">
            {ymd}
          </span>
          <ul className="space-y-0.5">
            {summary.map((line) => (
              <li
                key={line}
                className={
                  isFeriado(line) ? "font-medium text-danger" : "text-ink"
                }
              >
                {line}
              </li>
            ))}
          </ul>
        </span>
      ) : null}
    </button>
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

  const cells = useMemo(() => {
    const first = new Date(viewY, viewM, 1);
    // Monday-first index: Sun=0 -> 6, Mon=1 -> 0, ...
    const startPad = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
    const prevDays = new Date(viewY, viewM, 0).getDate();
    const today = toYmd(
      new Date().getFullYear(),
      new Date().getMonth(),
      new Date().getDate(),
    );
    const items: ReactNode[] = [];

    for (let i = 0; i < 42; i++) {
      let y = viewY;
      let m = viewM;
      let d: number;
      let outside = false;
      if (i < startPad) {
        d = prevDays - startPad + i + 1;
        m = viewM - 1;
        if (m < 0) {
          m = 11;
          y -= 1;
        }
        outside = true;
      } else if (i >= startPad + daysInMonth) {
        d = i - startPad - daysInMonth + 1;
        m = viewM + 1;
        if (m > 11) {
          m = 0;
          y += 1;
        }
        outside = true;
      } else {
        d = i - startPad + 1;
      }
      const ymd = toYmd(y, m, d);
      const dayEvents = agenda.filter((e) => coversDate(e, ymd));
      items.push(
        <DayButton
          key={`${ymd}-${i}`}
          ymd={ymd}
          label={d}
          kind={dayKind(dayEvents)}
          selected={value === ymd}
          today={today === ymd}
          outside={outside}
          summary={dayEvents.map((e) => e.titulo)}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
        />,
      );
    }
    return items;
  }, [agenda, onChange, value, viewM, viewY]);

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
          className="absolute z-20 mt-2 w-[19.5rem] rounded-lg border border-line bg-white p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <button
              type="button"
              className="rounded-md px-2 py-1 text-sm text-ink hover:bg-brand/10"
              onClick={() => shiftMonth(-1)}
              aria-label="Mês anterior"
            >
              ‹
            </button>
            <p className="text-sm font-semibold text-ink">
              {MONTHS[viewM]} {viewY}
            </p>
            <button
              type="button"
              className="rounded-md px-2 py-1 text-sm text-ink hover:bg-brand/10"
              onClick={() => shiftMonth(1)}
              aria-label="Próximo mês"
            >
              ›
            </button>
          </div>
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">{cells}</div>
          <div className="mt-3 flex flex-wrap gap-3 border-t border-line pt-2 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-danger/30" /> Feriado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-ink-muted/25" /> Evento
            </span>
          </div>
          {value ? (
            <button
              type="button"
              className="mt-2 text-xs font-medium text-brand hover:underline"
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
      {/* id dummy for label association with visible control */}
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
