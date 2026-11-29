/** Feriados BR (nacionais + regras estaduais/municipais parametrizadas). */

export type AmbitoFeriado = "nacional" | "estadual" | "municipal";

export type Feriado = {
  data: string; // YYYY-MM-DD
  titulo: string;
  ambito: AmbitoFeriado;
};

const AMBITO_LABEL: Record<AmbitoFeriado, string> = {
  nacional: "Feriado nacional",
  estadual: "Feriado estadual",
  municipal: "Feriado municipal",
};

export function feriadoEventoTitulo(f: Feriado): string {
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
  const list: Feriado[] = [
    { data: ymd(ano, 1, 1), titulo: "Confraternização Universal", ambito: "nacional" },
    {
      data: addDays(p.y, p.m, p.d, -48),
      titulo: "Carnaval (segunda-feira)",
      ambito: "nacional",
    },
    {
      data: addDays(p.y, p.m, p.d, -47),
      titulo: "Carnaval (terça-feira)",
      ambito: "nacional",
    },
    {
      data: addDays(p.y, p.m, p.d, -2),
      titulo: "Sexta-feira Santa",
      ambito: "nacional",
    },
    { data: ymd(ano, 4, 21), titulo: "Tiradentes", ambito: "nacional" },
    { data: ymd(ano, 5, 1), titulo: "Dia do Trabalho", ambito: "nacional" },
    {
      data: addDays(p.y, p.m, p.d, 60),
      titulo: "Corpus Christi",
      ambito: "nacional",
    },
    { data: ymd(ano, 9, 7), titulo: "Independência do Brasil", ambito: "nacional" },
    {
      data: ymd(ano, 10, 12),
      titulo: "Nossa Senhora Aparecida",
      ambito: "nacional",
    },
    { data: ymd(ano, 11, 2), titulo: "Finados", ambito: "nacional" },
    {
      data: ymd(ano, 11, 15),
      titulo: "Proclamação da República",
      ambito: "nacional",
    },
    {
      data: ymd(ano, 11, 20),
      titulo: "Dia Nacional de Zumbi e da Consciência Negra",
      ambito: "nacional",
    },
    { data: ymd(ano, 12, 25), titulo: "Natal", ambito: "nacional" },
  ];
  return list;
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

/** Feriados municipais conhecidos por UF + cidade. */
function municipais(ano: number, uf: string, cidade: string): Feriado[] {
  const u = uf.trim().toUpperCase();
  const c = normalizeCity(cidade);
  if (u === "MA" && (c === "sao luis" || c === "sao luis do maranhao")) {
    return [
      {
        data: ymd(ano, 9, 8),
        titulo: "Padroeira de São Luís — Nossa Senhora da Vitória",
        ambito: "municipal",
      },
    ];
  }
  return [];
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
  ];
  const byDate = new Map<string, Feriado>();
  for (const f of all) {
    const prev = byDate.get(f.data);
    if (!prev) {
      byDate.set(f.data, f);
      continue;
    }
    // Preferir o mais específico se coincidir a data
    const rank = { nacional: 1, estadual: 2, municipal: 3 } as const;
    if (rank[f.ambito] > rank[prev.ambito]) byDate.set(f.data, f);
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
