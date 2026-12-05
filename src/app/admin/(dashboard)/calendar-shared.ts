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
  | "ponto_facultativo"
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

export function isPontoFacultativo(titulo: string): boolean {
  return /^ponto facultativo\b/i.test(titulo.trim());
}

/** Feriado ou ponto facultativo — lembretes de agenda / cor neutra. */
export function isDiaEspecial(titulo: string): boolean {
  return isFeriado(titulo) || isPontoFacultativo(titulo);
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

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

const MESES_LONGOS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

/** Formato dd/mmm/aaaa — ex.: 05/dez/2027 */
export function formatBrMesCurto(value: string): string {
  const p = parseYmd(value.slice(0, 10));
  if (!p) return value.slice(0, 10);
  return `${pad(p.d)}/${MESES_CURTOS[p.m]}/${p.y}`;
}

/** Formato mês/aaaa a partir de YYYY-MM ou YYYY-MM-DD — ex.: janeiro/2027 */
export function formatMesAno(value: string): string {
  const key = value.slice(0, 7);
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7));
  if (!y || !m || m < 1 || m > 12) return key;
  return `${MESES_LONGOS[m - 1]}/${y}`;
}

export function mesKeyFromDate(value: string): string {
  return value.slice(0, 7);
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
  const hasPf = items.some((e) => isPontoFacultativo(e.titulo));
  const hasOutro = items.some((e) => !isDiaEspecial(e.titulo));
  if ((hasFeriado || hasPf) && hasOutro) return "misto";
  if (hasFeriado) return "feriado";
  if (hasPf) return "ponto_facultativo";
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
  // Prioridade visual: conflito > possível > evento > feriado (neutro)
  if (kind === "conflito") {
    tone = outside
      ? "bg-danger/10 text-danger/50"
      : "bg-danger/15 font-semibold text-danger hover:bg-danger/25";
  } else if (kind === "possivel") {
    tone = outside
      ? "bg-possible/10 text-possible/50"
      : "bg-possible/15 font-semibold text-possible hover:bg-possible/25";
  } else if (kind === "evento" || kind === "misto") {
    tone = outside
      ? "bg-event/10 text-event/50"
      : "bg-event/15 font-semibold text-event hover:bg-event/25";
  } else if (kind === "feriado" || kind === "ponto_facultativo") {
    tone = outside
      ? "bg-ink-muted/5 text-ink-muted/40"
      : "bg-ink-muted/10 font-medium text-ink-muted hover:bg-ink-muted/20";
  }
  if (selected) {
    if (kind === "conflito") {
      tone = "bg-danger font-semibold text-white hover:bg-danger";
    } else if (kind === "possivel") {
      tone = "bg-possible font-semibold text-white hover:bg-possible";
    } else if (kind === "evento" || kind === "misto") {
      tone = "bg-event font-semibold text-white hover:bg-event";
    } else if (kind === "feriado" || kind === "ponto_facultativo") {
      tone = "bg-ink-muted font-semibold text-white hover:bg-ink-muted";
    } else {
      tone = "bg-brand font-semibold text-white hover:bg-brand";
    }
  } else if (today) {
    tone += " ring-1 ring-brand/40";
  }
  return tone;
}

export function kindDotClass(kind: DayKind): string {
  if (kind === "conflito") return "bg-danger";
  if (kind === "possivel") return "bg-possible";
  if (kind === "evento" || kind === "misto") return "bg-event";
  if (kind === "feriado" || kind === "ponto_facultativo") return "bg-ink-muted";
  return "bg-ink-muted";
}
