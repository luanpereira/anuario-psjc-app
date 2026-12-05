/** Feriados BR + pontos facultativos (São Luís/MA curados do Diário Oficial). */

export type AmbitoFeriado = "nacional" | "estadual" | "municipal";

export type NaturezaFeriado = "feriado" | "ponto_facultativo";

export type Feriado = {
  data: string; // YYYY-MM-DD
  titulo: string;
  ambito: AmbitoFeriado;
  natureza: NaturezaFeriado;
};

const AMBITO_LABEL: Record<AmbitoFeriado, string> = {
  nacional: "Feriado nacional",
  estadual: "Feriado estadual",
  municipal: "Feriado municipal",
};

export function feriadoEventoTitulo(f: Feriado): string {
  if (f.natureza === "ponto_facultativo") {
    return `Ponto facultativo — ${f.titulo}`;
  }
  return `${AMBITO_LABEL[f.ambito]} — ${f.titulo}`;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function ymd(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function addDays(year: number, month: number, day: number, delta: number): string {
  const d = new Date(Date.UTC(year, month - 1, day));
  d.setUTCDate(d.getUTCDate() + delta);
  return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Domingo de Páscoa (algoritmo gregoriano anônimo). */
export function pascoa(year: number): { y: number; m: number; d: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { y: year, m: month, d: day };
}

function nacionais(ano: number): Feriado[] {
  const p = pascoa(ano);
  return [
    {
      data: ymd(ano, 1, 1),
      titulo: "Confraternização Universal",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: addDays(p.y, p.m, p.d, -2),
      titulo: "Sexta-feira Santa",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 4, 21),
      titulo: "Tiradentes",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 5, 1),
      titulo: "Dia do Trabalho",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: addDays(p.y, p.m, p.d, 60),
      titulo: "Corpus Christi",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 9, 7),
      titulo: "Independência do Brasil",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 10, 12),
      titulo: "Nossa Senhora Aparecida",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 11, 2),
      titulo: "Finados",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 11, 15),
      titulo: "Proclamação da República",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 11, 20),
      titulo: "Dia Nacional de Zumbi e da Consciência Negra",
      ambito: "nacional",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 12, 25),
      titulo: "Natal",
      ambito: "nacional",
      natureza: "feriado",
    },
  ];
}

/** Feriados estaduais conhecidos por UF. */
function estaduais(ano: number, uf: string): Feriado[] {
  const u = uf.trim().toUpperCase();
  if (u === "MA") {
    return [
      {
        data: ymd(ano, 7, 28),
        titulo: "Adesão do Maranhão à Independência do Brasil",
        ambito: "estadual",
        natureza: "feriado",
      },
    ];
  }
  return [];
}

function normalizeCity(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function isSaoLuis(uf: string, cidade: string): boolean {
  const u = uf.trim().toUpperCase();
  const c = normalizeCity(cidade);
  return u === "MA" && (c === "sao luis" || c === "sao luis do maranhao");
}

/** Feriados municipais — São Luís/MA (calendário oficial da Prefeitura). */
function municipais(ano: number, uf: string, cidade: string): Feriado[] {
  if (!isSaoLuis(uf, cidade)) return [];
  return [
    {
      data: ymd(ano, 6, 29),
      titulo: "Dia de São Pedro",
      ambito: "municipal",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 9, 8),
      titulo: "Natividade de Nossa Senhora / Aniversário da Cidade",
      ambito: "municipal",
      natureza: "feriado",
    },
    {
      data: ymd(ano, 12, 8),
      titulo: "Dia de Nossa Senhora da Conceição",
      ambito: "municipal",
      natureza: "feriado",
    },
  ];
}

/**
 * Pontos facultativos recorrentes — São Luís/MA.
 * Datas móveis via Páscoa; servidor público usa 28/10 como base.
 */
function pontosFacultativosSaoLuis(ano: number): Feriado[] {
  const p = pascoa(ano);
  return [
    {
      data: addDays(p.y, p.m, p.d, -48),
      titulo: "Carnaval (segunda-feira)",
      ambito: "municipal",
      natureza: "ponto_facultativo",
    },
    {
      data: addDays(p.y, p.m, p.d, -47),
      titulo: "Carnaval (terça-feira)",
      ambito: "municipal",
      natureza: "ponto_facultativo",
    },
    {
      data: addDays(p.y, p.m, p.d, -46),
      titulo: "Quarta-feira de Cinzas",
      ambito: "municipal",
      natureza: "ponto_facultativo",
    },
    {
      data: addDays(p.y, p.m, p.d, -3),
      titulo: "Quinta-feira Santa",
      ambito: "municipal",
      natureza: "ponto_facultativo",
    },
    {
      data: ymd(ano, 6, 30),
      titulo: "Dia de São Marçal",
      ambito: "municipal",
      natureza: "ponto_facultativo",
    },
    {
      data: ymd(ano, 10, 28),
      titulo: "Dia do Servidor Público",
      ambito: "municipal",
      natureza: "ponto_facultativo",
    },
  ];
}

export function listFeriados(
  ano: number,
  uf: string,
  cidade: string,
): Feriado[] {
  const all = [
    ...nacionais(ano),
    ...estaduais(ano, uf),
    ...municipais(ano, uf, cidade),
    ...(isSaoLuis(uf, cidade) ? pontosFacultativosSaoLuis(ano) : []),
  ];
  const byDate = new Map<string, Feriado>();
  for (const f of all) {
    const prev = byDate.get(f.data);
    if (!prev) {
      byDate.set(f.data, f);
      continue;
    }
    // Preferir feriado a ponto facultativo; depois o mais específico (municipal > estadual > nacional)
    const natRank = { feriado: 2, ponto_facultativo: 1 } as const;
    const ambRank = { nacional: 1, estadual: 2, municipal: 3 } as const;
    if (natRank[f.natureza] > natRank[prev.natureza]) {
      byDate.set(f.data, f);
      continue;
    }
    if (
      natRank[f.natureza] === natRank[prev.natureza] &&
      ambRank[f.ambito] > ambRank[prev.ambito]
    ) {
      byDate.set(f.data, f);
    }
  }
  return [...byDate.values()].sort((a, b) => a.data.localeCompare(b.data));
}

export const UFS_BRASIL = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const;
