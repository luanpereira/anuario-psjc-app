/** Shared catalogs for admin forms — patterns mined from Anuário PSJC 2026. */

export function sortAlpha<T extends string>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }));
}

function sortByLabel<T extends { label: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) =>
    a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }),
  );
}

export const PAPEIS_DIRETORIO = sortAlpha([
  "Coordenador",
  "Vice-coordenador",
  "Secretário",
  "Vice-secretário",
  "Tesoureiro",
  "Vice-tesoureiro",
  "Pároco",
  "Administrador",
  "Vigário",
  "Diácono",
  "Religioso",
] as const);

/** Papéis do diretório que entram no seletor de celebrante. */
export const PAPEIS_CELEBRANTE = sortAlpha([
  "Pároco",
  "Administrador",
  "Vigário",
  "Diácono",
  "Religioso",
] as const);

/**
 * Opções fixas de celebrante do calendário 2026
 * (além dos nomes do clero no diretório).
 */
export const CELEBRANTES_FIXOS = sortAlpha([
  "MCP",
  "Colaborador",
  "MESCE",
  "Padres",
] as const);

export const GRADE_TIPOS = sortByLabel([
  { value: "missa", label: "Missa" },
  { value: "celebracao", label: "Celebração" },
  { value: "reuniao", label: "Reunião" },
  { value: "adoracao", label: "Adoração" },
  { value: "encontro", label: "Encontro" },
] as const);

export type GradeTipo = (typeof GRADE_TIPOS)[number]["value"];

/** Títulos recorrentes no calendário de missas/reuniões 2026. */
export const TITULOS_GRADE = sortAlpha([
  "Missa",
  "Missa (Crianças)",
  "Missa com Batizado",
  "Celebração da Palavra",
  "Celebração da Palavra (Catequese)",
  "Celebração do Batismo",
  "Celebração Votiva",
  "Missa Votiva ao Sagrado Coração de Jesus",
  "Adoração ao Santíssimo",
  "Conselho da Comunidade",
  "Reunião do Batismo",
  "Encontro nas famílias (CEM)",
  "Formação",
] as const);

/** Títulos frequentes no calendário de atividades. */
export const TITULOS_EVENTO = sortAlpha([
  "Missa",
  "Missa especial",
  "Missa votiva",
  "Celebração da Palavra",
  "Reunião do CPP",
  "Reunião do CAEP",
  "Formação paroquial",
  "Feriado",
  "Via-Sacra",
  "Assembleia Paroquial",
] as const);

/**
 * Horários mais usados no anuário 2026 (formato HH:MM).
 * Fonte: calendário de missas, reuniões e atividades.
 */
export const HORARIOS_COMUNS = [
  "07:00",
  "08:00",
  "08:30",
  "09:00",
  "10:30",
  "12:00",
  "14:00",
  "15:00",
  "16:00",
  "16:30",
  "17:00",
  "18:00",
  "19:00",
  "19:30",
  "20:00",
] as const;

/**
 * Tokens de regra do calendário 2026
 * (ordinais, faixas 1ª–4ª/5ª, dias, Todo, Quinzenal, Rotativo).
 */
export const REGRA_ORDINAIS = ["1º", "2º", "3º", "4º", "5º", "Todo"] as const;

export const REGRA_FAIXAS = ["1ª–4ª", "1ª–5ª"] as const;

export const REGRA_DIAS = sortAlpha([
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
] as const);

export const REGRA_EXTRA = sortAlpha(["Quinzenal", "Rotativo"] as const);

export const REGRA_OPCOES = [
  ...REGRA_ORDINAIS,
  ...REGRA_FAIXAS,
  ...REGRA_DIAS,
  ...REGRA_EXTRA,
] as const;

export type EdicaoStatus = "aberto" | "homologado";

export function gradeTipoLabel(tipo: string): string {
  return GRADE_TIPOS.find((t) => t.value === tipo)?.label ?? tipo;
}

export function parseRegraTokens(value: string | null | undefined): string[] {
  if (!value?.trim()) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.map(String).filter(Boolean);
    }
  } catch {
    // legacy free-text: split on common separators
  }
  return value
    .split(/[,;/]| e /i)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function serializeRegraTokens(tokens: string[]): string {
  return JSON.stringify(tokens);
}

export function formatRegraLabel(tokens: string[]): string {
  if (tokens.length === 0) return "";
  const faixas = tokens.filter((t) =>
    (REGRA_FAIXAS as readonly string[]).includes(t),
  );
  const ordinais = tokens.filter((t) =>
    (REGRA_ORDINAIS as readonly string[]).includes(t),
  );
  const dias = tokens.filter((t) =>
    (REGRA_DIAS as readonly string[]).includes(t),
  );
  const extras = tokens.filter((t) =>
    (REGRA_EXTRA as readonly string[]).includes(t),
  );
  const parts: string[] = [];
  const ordem = [...faixas, ...ordinais];
  if (ordem.length && dias.length) {
    parts.push(`${ordem.join(" e ")} ${dias.join(" e ")}`);
  } else if (ordem.length) {
    parts.push(ordem.join(" e "));
  } else if (dias.length) {
    parts.push(dias.join(" e "));
  }
  if (extras.length) parts.push(extras.join(" e "));
  return parts.join(" · ");
}

export function formatHorarioRange(
  inicio: string | null | undefined,
  fim?: string | null | undefined,
): string {
  const a = (inicio ?? "").trim();
  const b = (fim ?? "").trim();
  if (a && b) return `${a}–${b}`;
  return a || b || "";
}

/** Normaliza telefone BR comum no anuário: (98) 9XXXX-XXXX. */
export function normalizeTelefone(
  value: string | null | undefined,
): string | null {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return String(value).trim() || null;
}

export function parseGradeTipo(value: FormDataEntryValue | null): GradeTipo {
  const raw = String(value ?? "missa");
  if (
    raw === "missa" ||
    raw === "celebracao" ||
    raw === "reuniao" ||
    raw === "adoracao" ||
    raw === "encontro"
  ) {
    return raw;
  }
  return "missa";
}
