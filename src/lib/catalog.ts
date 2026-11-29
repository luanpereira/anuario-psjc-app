/** Shared catalogs for admin forms (safe for server components). */

export const PAPEIS_DIRETORIO = [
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
] as const;

/** Papéis do diretório que entram no seletor de celebrante. */
export const PAPEIS_CELEBRANTE = [
  "Pároco",
  "Administrador",
  "Vigário",
  "Diácono",
  "Religioso",
] as const;

/** Opções fixas extras de celebrante (além dos nomes do diretório). */
export const CELEBRANTES_FIXOS = ["MCP", "Colaborador"] as const;

/**
 * Tokens de regra extraídos do calendário paroquial 2026
 * (1º–5º + dias + Todo + Quinzenal). Multi-select.
 */
export const REGRA_ORDINAIS = ["1º", "2º", "3º", "4º", "5º", "Todo"] as const;

export const REGRA_DIAS = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
] as const;

export const REGRA_EXTRA = ["Quinzenal"] as const;

export const REGRA_OPCOES = [
  ...REGRA_ORDINAIS,
  ...REGRA_DIAS,
  ...REGRA_EXTRA,
] as const;

export type EdicaoStatus = "aberto" | "homologado";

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
  if (ordinais.length && dias.length) {
    parts.push(`${ordinais.join(" e ")} ${dias.join(" e ")}`);
  } else if (ordinais.length) {
    parts.push(ordinais.join(" e "));
  } else if (dias.length) {
    parts.push(dias.join(" e "));
  }
  if (extras.length) parts.push(extras.join(" e "));
  return parts.join(" · ");
}
