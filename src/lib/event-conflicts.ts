import { HORARIOS_COMUNS } from "@/lib/catalog";

export type EventoConflitoInput = {
  id: string;
  titulo: string;
  data_inicio: string;
  data_fim: string | null;
  horario: string;
  horario_fim?: string | null;
  local: string | null;
};

export type NivelConflito = "conflito" | "possivel";

export type ConflitoDetalhe = {
  comId: string;
  comTitulo: string;
  nivel: NivelConflito;
  dimsComparadas: Array<"data" | "horario" | "local">;
};

export type EventoConflitoStatus = {
  nivel: NivelConflito | null;
  detalhes: ConflitoDetalhe[];
  sugestoes: {
    datas: string[];
    horarios: string[];
    locais: string[];
  };
};

function dateOnly(value: string): string {
  return value.slice(0, 10);
}

function hasDate(e: EventoConflitoInput): boolean {
  return Boolean(e.data_inicio?.trim());
}

function hasHorario(e: EventoConflitoInput): boolean {
  return Boolean(e.horario?.trim());
}

function hasLocal(e: EventoConflitoInput): boolean {
  return Boolean(e.local?.trim());
}

function datesOverlap(a: EventoConflitoInput, b: EventoConflitoInput): boolean {
  const aStart = dateOnly(a.data_inicio);
  const aEnd = a.data_fim ? dateOnly(a.data_fim) : aStart;
  const bStart = dateOnly(b.data_inicio);
  const bEnd = b.data_fim ? dateOnly(b.data_fim) : bStart;
  return aStart <= bEnd && bStart <= aEnd;
}

function toMinutes(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function timeRange(e: EventoConflitoInput): { start: number; end: number } | null {
  const start = toMinutes(e.horario);
  if (start == null) return null;
  const endRaw = (e.horario_fim ?? "").trim();
  const end = endRaw ? toMinutes(endRaw) : start + 59;
  if (end == null) return { start, end: start + 59 };
  return { start, end: Math.max(end, start) };
}

/** Intervalos semiabertos [início, fim): encerrar às 17h e começar às 17h não conflita. */
function timesOverlap(a: EventoConflitoInput, b: EventoConflitoInput): boolean {
  const ra = timeRange(a);
  const rb = timeRange(b);
  if (!ra || !rb) return false;
  return ra.start < rb.end && rb.start < ra.end;
}

function localsEqual(a: EventoConflitoInput, b: EventoConflitoInput): boolean {
  return (a.local ?? "").trim().toLocaleLowerCase("pt-BR") ===
    (b.local ?? "").trim().toLocaleLowerCase("pt-BR");
}

function comparePair(
  a: EventoConflitoInput,
  b: EventoConflitoInput,
): ConflitoDetalhe | null {
  type Dim = "data" | "horario" | "local";
  const comparable: Dim[] = [];
  const matches: Dim[] = [];

  if (hasDate(a) && hasDate(b)) {
    comparable.push("data");
    if (datesOverlap(a, b)) matches.push("data");
  }
  if (hasHorario(a) && hasHorario(b)) {
    comparable.push("horario");
    if (timesOverlap(a, b)) matches.push("horario");
  }
  if (hasLocal(a) && hasLocal(b)) {
    comparable.push("local");
    if (localsEqual(a, b)) matches.push("local");
  }

  if (comparable.length === 0) return null;
  if (matches.length !== comparable.length) return null;

  const incomplete =
    comparable.length < 3 ||
    !hasDate(a) ||
    !hasDate(b) ||
    !hasHorario(a) ||
    !hasHorario(b) ||
    !hasLocal(a) ||
    !hasLocal(b);

  const nivel: NivelConflito =
    !incomplete && comparable.length === 3 ? "conflito" : "possivel";

  return {
    comId: b.id,
    comTitulo: b.titulo,
    nivel,
    dimsComparadas: comparable,
  };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function addDaysYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

function isSlotFree(
  candidate: EventoConflitoInput,
  others: EventoConflitoInput[],
): boolean {
  for (const other of others) {
    if (other.id === candidate.id) continue;
    const detail = comparePair(candidate, other);
    if (detail?.nivel === "conflito") return false;
  }
  return true;
}

function buildSuggestions(
  event: EventoConflitoInput,
  all: EventoConflitoInput[],
  locaisDisponiveis: string[],
): EventoConflitoStatus["sugestoes"] {
  const others = all.filter((e) => e.id !== event.id);
  const datas: string[] = [];
  const horarios: string[] = [];
  const locais: string[] = [];

  if (hasDate(event)) {
    const base = dateOnly(event.data_inicio);
    for (let i = 1; i <= 21 && datas.length < 5; i++) {
      const next = addDaysYmd(base, i);
      const trial = { ...event, data_inicio: next, data_fim: null };
      if (isSlotFree(trial, others)) datas.push(next);
    }
  }

  if (hasHorario(event) || hasDate(event)) {
    for (const h of HORARIOS_COMUNS) {
      if (horarios.length >= 5) break;
      if (h === event.horario.trim()) continue;
      const trial = {
        ...event,
        horario: h,
        horario_fim: "",
      };
      if (isSlotFree(trial, others)) horarios.push(h);
    }
  }

  const locaisBase = [
    ...locaisDisponiveis,
    ...all.map((e) => (e.local ?? "").trim()).filter(Boolean),
  ];
  const uniqueLocais = [...new Set(locaisBase.map((l) => l.trim()))].filter(
    Boolean,
  );
  for (const local of uniqueLocais) {
    if (locais.length >= 5) break;
    if (
      local.toLocaleLowerCase("pt-BR") ===
      (event.local ?? "").trim().toLocaleLowerCase("pt-BR")
    ) {
      continue;
    }
    const trial = { ...event, local };
    if (isSlotFree(trial, others)) locais.push(local);
  }

  return { datas, horarios, locais };
}

export function analyzeEventConflicts(
  eventos: EventoConflitoInput[],
  locaisDisponiveis: string[] = [],
): Map<string, EventoConflitoStatus> {
  const map = new Map<string, EventoConflitoStatus>();
  for (const e of eventos) {
    map.set(e.id, {
      nivel: null,
      detalhes: [],
      sugestoes: { datas: [], horarios: [], locais: [] },
    });
  }

  for (let i = 0; i < eventos.length; i++) {
    for (let j = i + 1; j < eventos.length; j++) {
      const a = eventos[i];
      const b = eventos[j];
      const ab = comparePair(a, b);
      if (!ab) continue;
      const ba: ConflitoDetalhe = {
        comId: a.id,
        comTitulo: a.titulo,
        nivel: ab.nivel,
        dimsComparadas: ab.dimsComparadas,
      };
      map.get(a.id)!.detalhes.push(ab);
      map.get(b.id)!.detalhes.push(ba);
    }
  }

  for (const e of eventos) {
    const status = map.get(e.id)!;
    const hasConflito = status.detalhes.some((d) => d.nivel === "conflito");
    const hasPossivel = status.detalhes.some((d) => d.nivel === "possivel");
    status.nivel = hasConflito ? "conflito" : hasPossivel ? "possivel" : null;
    if (status.nivel) {
      status.sugestoes = buildSuggestions(e, eventos, locaisDisponiveis);
    }
  }

  return map;
}

export function countConflicts(eventos: EventoConflitoInput[]): {
  conflitos: number;
  possiveis: number;
} {
  const map = analyzeEventConflicts(eventos);
  let conflitos = 0;
  let possiveis = 0;
  for (const s of map.values()) {
    if (s.nivel === "conflito") conflitos += 1;
    else if (s.nivel === "possivel") possiveis += 1;
  }
  return { conflitos, possiveis };
}

export function editionHasHardConflicts(
  eventos: EventoConflitoInput[],
): boolean {
  return countConflicts(eventos).conflitos > 0;
}
