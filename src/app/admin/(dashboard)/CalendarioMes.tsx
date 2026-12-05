"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  WEEKDAYS,
  MONTHS,
  coversDate,
  dayKind,
  dayToneClasses,
  kindDotClass,
  isFeriado,
  toYmd,
  type EventoAgendaRef,
  type DayKind,
} from "@/app/admin/(dashboard)/calendar-shared";

function DayCell({
  ymd,
  label,
  kind,
  selected,
  today,
  outside,
  summary,
  interactive,
  onSelect,
}: {
  ymd: string;
  label: number;
  kind: DayKind;
  selected: boolean;
  today: boolean;
  outside: boolean;
  summary: string[];
  interactive: boolean;
  onSelect?: (ymd: string) => void;
}) {
  const [tip, setTip] = useState(false);
  const base =
    "relative flex h-8 w-8 items-center justify-center rounded-md text-xs transition sm:h-9 sm:w-9 sm:text-sm";
  const tone = dayToneClasses(kind, selected, outside, today);
  const showTip = tip && summary.length > 0;

  const inner = (
    <>
      {label}
      {kind && !selected ? (
        <span
          className={`absolute bottom-1 h-1 w-1 rounded-full ${kindDotClass(kind)}`}
          aria-hidden
        />
      ) : null}
      {showTip ? (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-30 w-52 -translate-x-1/2 rounded-md border border-line bg-white px-2.5 py-2 text-left text-xs leading-snug text-ink shadow-md"
        >
          <span className="mb-1 block font-semibold text-ink-muted">{ymd}</span>
          <ul className="space-y-0.5">
            {summary.map((line) => (
              <li
                key={line}
                className={
                  line.toLowerCase().includes("[conflito]")
                    ? "font-medium text-danger"
                    : line.toLowerCase().includes("[possível")
                      ? "font-medium text-possible"
                      : isFeriado(line)
                        ? "text-ink-muted"
                        : "font-medium text-event"
                }
              >
                {line}
              </li>
            ))}
          </ul>
        </span>
      ) : null}
    </>
  );

  const handlers = {
    onMouseEnter: () => summary.length > 0 && setTip(true),
    onMouseLeave: () => setTip(false),
    onFocus: () => summary.length > 0 && setTip(true),
    onBlur: () => setTip(false),
  };

  if (interactive) {
    return (
      <button
        type="button"
        className={`${base} ${tone}`}
        onClick={() => onSelect?.(ymd)}
        aria-label={summary.length ? `${ymd}: ${summary.join("; ")}` : ymd}
        {...handlers}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      className={`${base} ${tone}`}
      aria-label={summary.length ? `${ymd}: ${summary.join("; ")}` : ymd}
      tabIndex={summary.length ? 0 : undefined}
      {...handlers}
    >
      {inner}
    </div>
  );
}

export function CalendarioMes({
  year,
  monthIndex,
  agenda,
  selected,
  interactive = false,
  onSelect,
  showLegend = false,
}: {
  year: number;
  monthIndex: number;
  agenda: EventoAgendaRef[];
  selected?: string;
  interactive?: boolean;
  onSelect?: (ymd: string) => void;
  showLegend?: boolean;
}) {
  const cells = useMemo(() => {
    const first = new Date(year, monthIndex, 1);
    const startPad = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const prevDays = new Date(year, monthIndex, 0).getDate();
    const today = toYmd(
      new Date().getFullYear(),
      new Date().getMonth(),
      new Date().getDate(),
    );
    const items: ReactNode[] = [];

    for (let i = 0; i < 42; i++) {
      let y = year;
      let m = monthIndex;
      let d: number;
      let outside = false;
      if (i < startPad) {
        d = prevDays - startPad + i + 1;
        m = monthIndex - 1;
        if (m < 0) {
          m = 11;
          y -= 1;
        }
        outside = true;
      } else if (i >= startPad + daysInMonth) {
        d = i - startPad - daysInMonth + 1;
        m = monthIndex + 1;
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
      const summary = dayEvents.map((e) => {
        const tag =
          e.conflitoNivel === "conflito"
            ? " [conflito]"
            : e.conflitoNivel === "possivel"
              ? " [possível conflito]"
              : "";
        return `${e.titulo}${tag}`;
      });
      items.push(
        <DayCell
          key={`${ymd}-${i}`}
          ymd={ymd}
          label={d}
          kind={dayKind(dayEvents)}
          selected={selected === ymd}
          today={today === ymd}
          outside={outside}
          summary={summary}
          interactive={interactive}
          onSelect={onSelect}
        />,
      );
    }
    return items;
  }, [agenda, interactive, monthIndex, onSelect, selected, year]);

  return (
    <div className="rounded-lg border border-line bg-white/80 p-3">
      <p className="mb-2 text-center text-sm font-semibold text-ink">
        {MONTHS[monthIndex]} {year}
      </p>
      <div className="mb-1 grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold tracking-wide text-ink-muted uppercase sm:text-[11px]">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">{cells}</div>
      {showLegend ? (
          <div className="mt-3 flex flex-wrap gap-3 border-t border-line pt-2 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-ink-muted/30" /> Feriado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-event/30" /> Evento
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-danger/30" /> Conflito
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-possible/30" /> Possível
            </span>
          </div>
      ) : null}
    </div>
  );
}
