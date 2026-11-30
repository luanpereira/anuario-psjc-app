import type { NivelConflito } from "@/lib/event-conflicts";

export type EventoAgendaRef = {
  id: string;
  titulo: string;
  data_inicio: string;
  data_fim: string | null;
  horario?: string;
  local?: string | null;
  conflitoNivel?: NivelConflito | null;
};

export type DayKind =
  | "feriado"
  | "evento"
  | "misto"
  | "conflito"
  | "possivel"
  | null;

export const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const MONTHS = [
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

export function isFeriado(titulo: string): boolean {
  return /^feriado\b/i.test(titulo.trim());
}

export function dateOnly(value: string): string {
  return value.slice(0, 10);
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

export function parseYmd(
  value: string,
): { y: number; m: number; d: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  return { y, m: m - 1, d };
}

export function formatBr(value: string): string {
  const p = parseYmd(value);
  if (!p) return "Selecionar data";
  return `${pad(p.d)}/${pad(p.m + 1)}/${p.y}`;
}

export function coversDate(evento: EventoAgendaRef, day: string): boolean {
  const start = dateOnly(evento.data_inicio);
  const end = evento.data_fim ? dateOnly(evento.data_fim) : start;
  return day >= start && day <= end;
}

export function dayKind(items: EventoAgendaRef[]): DayKind {
  if (items.length === 0) return null;
  if (items.some((e) => e.conflitoNivel === "conflito")) return "conflito";
  if (items.some((e) => e.conflitoNivel === "possivel")) return "possivel";
  const hasFeriado = items.some((e) => isFeriado(e.titulo));
  const hasOutro = items.some((e) => !isFeriado(e.titulo));
  if (hasFeriado && hasOutro) return "misto";
  if (hasFeriado) return "feriado";
  return "evento";
}

export function dayToneClasses(
  kind: DayKind,
  selected: boolean,
  outside: boolean,
  today: boolean,
): string {
  let tone = "text-ink hover:bg-brand/10";
  if (outside) tone = "text-ink-muted/40 hover:bg-ink-muted/5";
  if (kind === "feriado" || kind === "misto") {
    tone = outside
      ? "bg-danger/10 text-danger/50"
      : "bg-danger/15 font-semibold text-danger hover:bg-danger/25";
  } else if (kind === "conflito") {
    tone = outside
      ? "bg-conflict/10 text-conflict/50"
      : "bg-conflict/15 font-semibold text-conflict hover:bg-conflict/25";
  } else if (kind === "possivel") {
    tone = outside
      ? "bg-possible/10 text-possible/50"
      : "bg-possible/15 font-semibold text-possible hover:bg-possible/25";
  } else if (kind === "evento") {
    tone = outside
      ? "bg-ink-muted/5 text-ink-muted/50"
      : "bg-ink-muted/10 font-medium text-ink hover:bg-ink-muted/20";
  }
  if (selected) {
    if (kind === "feriado" || kind === "misto") {
      tone = "bg-danger font-semibold text-white hover:bg-danger";
    } else if (kind === "conflito") {
      tone = "bg-conflict font-semibold text-white hover:bg-conflict";
    } else if (kind === "possivel") {
      tone = "bg-possible font-semibold text-white hover:bg-possible";
    } else {
      tone = "bg-brand font-semibold text-white hover:bg-brand";
    }
  } else if (today) {
    tone += " ring-1 ring-brand/40";
  }
  return tone;
}

export function kindDotClass(kind: DayKind): string {
  if (kind === "evento") return "bg-ink-muted";
  if (kind === "conflito") return "bg-conflict";
  if (kind === "possivel") return "bg-possible";
  return "bg-danger";
}
