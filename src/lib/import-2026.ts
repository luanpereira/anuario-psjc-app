import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizeTelefone, PAPEIS_DIRETORIO } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { ALL_GRADES_2026 } from "@/lib/import-2026-grades";
import { listComunidades, listSegmentos } from "@/lib/data";

export type ContatoImport = {
  nome: string;
  nome2: string;
  papel: string | null;
  telefone: string | null;
  telefone2: string | null;
  comunidade_slug: string | null;
  segmento_slug: string | null;
  ordem: number;
  provisao_inicio?: string | null;
  provisao_fim?: string | null;
};

const PAPEL_ALIASES: Record<string, string> = {
  coordenador: "Coordenador",
  coordenadora: "Coordenador",
  coordenadores: "Coordenador",
  "vice-coordenador": "Vice-coordenador",
  "vice-coordenadora": "Vice-coordenador",
  "vice - coordenador": "Vice-coordenador",
  "vice - coordenadora": "Vice-coordenador",
  "vice - coordenadores": "Vice-coordenador",
  "vice coordenador": "Vice-coordenador",
  "vice coordenadora": "Vice-coordenador",
  secretario: "Secretário",
  secretaria: "Secretário",
  secretarios: "Secretário",
  secretária: "Secretário",
  secretárias: "Secretário",
  "vice-secretario": "Vice-secretário",
  "vice-secretaria": "Vice-secretário",
  "vice - secretario": "Vice-secretário",
  "vice - secretaria": "Vice-secretário",
  "vice - secretários": "Vice-secretário",
  "vice - secretárias": "Vice-secretário",
  tesoureiro: "Tesoureiro",
  tesoureira: "Tesoureiro",
  tesoureiros: "Tesoureiro",
  "vice-tesoureiro": "Vice-tesoureiro",
  "vice-tesoureira": "Vice-tesoureiro",
  "vice - tesoureiro": "Vice-tesoureiro",
  "vice - tesoureira": "Vice-tesoureiro",
  "vice - tesoureiros": "Vice-tesoureiro",
  presidente: "Presidente",
  "vice-presidente": "Vice-presidente",
  "vice - presidente": "Vice-presidente",
  "vice presidente": "Vice-presidente",
  "orientador espiritual": "Orientador espiritual",
  paroco: "Pároco",
  pároco: "Pároco",
  vigario: "Vigário",
  vigário: "Vigário",
  diacono: "Diácono",
  diácono: "Diácono",
};

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function mapPapel(raw: string): string | null {
  const key = fold(raw).replace(/\s+/g, " ");
  const mapped = PAPEL_ALIASES[key];
  if (mapped && (PAPEIS_DIRETORIO as readonly string[]).includes(mapped)) {
    return mapped;
  }
  const exact = (PAPEIS_DIRETORIO as readonly string[]).find(
    (p) => fold(p) === key,
  );
  return exact ?? null;
}

function splitNames(raw: string): { nome: string; nome2: string } {
  const cleaned = raw
    .replace(/\s+/g, " ")
    .replace(/^[:.\s]+/, "")
    .trim();
  const parts = cleaned.split(/\s+e\s+/i);
  if (parts.length >= 2) {
    return { nome: parts[0].trim(), nome2: parts.slice(1).join(" e ").trim() };
  }
  return { nome: cleaned, nome2: "" };
}

function parsePhones(raw: string): { telefone: string | null; telefone2: string | null } {
  const digitsBlocks = raw.match(/\d[\d\s\-.]{7,}\d/g) ?? [];
  const phones = digitsBlocks
    .map((b) => {
      const only = b.replace(/\D/g, "");
      let d = only;
      if (d.length === 8 || d.length === 9) d = `98${d}`;
      return normalizeTelefone(d);
    })
    .filter((p): p is string => Boolean(p && p.replace(/\D/g, "").length >= 10));
  return {
    telefone: phones[0] ?? null,
    telefone2: phones[1] ?? null,
  };
}

const COMUNIDADE_HINTS: Array<{ match: RegExp; slug: string }> = [
  { match: /gra[cç]as|zenir/i, slug: "nossa-senhora-das-gracas" },
  { match: /f[aá]tima|ilh[eé]us/i, slug: "nossa-senhora-de-fatima" },
  { match: /ros[aá]rio|jana[ií]na/i, slug: "nossa-senhora-do-rosario" },
  { match: /efig[eê]nia/i, slug: "santa-efigenia" },
  { match: /luzia|riod/i, slug: "santa-luzia" },
  { match: /francisco|p[aá]ssaros/i, slug: "sao-francisco-de-assis" },
  { match: /cal[aá]bria|matriz/i, slug: "sao-joao-calabria-matriz" },
  { match: /sagrada fam[ií]lia|apaco/i, slug: "sao-jose-da-sagrada-familia" },
];

const SEGMENTO_HINTS: Array<{ match: RegExp; slug: string }> = [
  { match: /\bcaep\b|assuntos econ[oô]micos/i, slug: "caep" },
  { match: /\bcpp\b|conselho paroquial de pastoral/i, slug: "cpp" },
  { match: /acolhida/i, slug: "pastoral-acolhida" },
  { match: /batismo/i, slug: "pastoral-batismo" },
  { match: /catequese/i, slug: "pastoral-catequese" },
  { match: /comunica[cç][aã]o/i, slug: "pastoral-comunicacao" },
  { match: /d[ií]zimo/i, slug: "pastoral-dizimo" },
  { match: /familiar/i, slug: "pastoral-familiar" },
  { match: /juventude|\bpj\b/i, slug: "pastoral-juventude" },
  { match: /liturgia/i, slug: "pastoral-liturgia" },
  { match: /pessoa idosa/i, slug: "pastoral-pessoa-idosa" },
  { match: /ac[oó]lito/i, slug: "ministerio-acolitos" },
  { match: /mestres? de cerim[oô]nia/i, slug: "mestres-de-cerimonia" },
  { match: /\bmcp\b|comunh[aã]o|eucaristia/i, slug: "mcp" },
  { match: /\bmesce\b/i, slug: "mesce" },
  { match: /m[uú]sica/i, slug: "ministerio-musica" },
  { match: /voz do pai/i, slug: "a-voz-do-pai" },
  { match: /apostolado/i, slug: "apostolado-da-oracao" },
  { match: /neo\s*catecumenato|neocatecumenato/i, slug: "neo-catecumenato" },
  { match: /legi[aã]o de maria/i, slug: "legiao-de-maria" },
  { match: /m[aã]es que oram/i, slug: "maes-que-oram" },
  { match: /\bmej\b/i, slug: "mej" },
  { match: /\bofs\b|osf|franciscana/i, slug: "ofs" },
  { match: /\biam\b|inf[aâ]ncia/i, slug: "iam" },
  { match: /\becc\b/i, slug: "ecc" },
  { match: /\bejc\b/i, slug: "ejc" },
];

function detectContext(
  before: string,
): { comunidade_slug: string | null; segmento_slug: string | null } {
  const window = before.slice(-500);
  let comunidade_slug: string | null = null;
  let segmento_slug: string | null = null;
  for (const h of COMUNIDADE_HINTS) {
    if (h.match.test(window)) {
      comunidade_slug = h.slug;
      break;
    }
  }
  for (const h of SEGMENTO_HINTS) {
    if (h.match.test(window)) {
      segmento_slug = h.slug;
      break;
    }
  }
  return { comunidade_slug, segmento_slug };
}

const ENTRY_RE =
  /(Coordenador(?:a|es)?|Vice\s*[-–]?\s*Coordenador(?:a|es)?|Vice\s*[-–]?\s*Presidente|Presidente(?:\s*\([^)]+\))?|Secretári[oa]s?|Vice\s*[-–]?\s*Secretári[oa]s?|Tesoureir[oa]s?|Vice\s*[-–]?\s*Tesoureir[oa]s?|Orientador Espiritual)\s*:?\s*([A-Za-zÀ-ÿ0-9 .'\-]+?)\s*[-–]\s*Cel\.?\s*\(?(\d{0,2})\)?\s*([\d\s\-;.]+)/gi;

function lastIndexOfRe(text: string, re: RegExp): number {
  const flags = re.flags.includes("g") ? re.flags : `${re.flags}g`;
  const global = new RegExp(re.source, flags);
  let last = -1;
  let m: RegExpExecArray | null;
  while ((m = global.exec(text)) !== null) last = m.index;
  return last;
}

export function parseContatosFromExtract(text: string): ContatoImport[] {
  // Evitar o sumário: pegar a última ocorrência do título da seção.
  const start = lastIndexOfRe(text, /COORDENAÇÕES NA PARÓQUIA/i);
  const endMarker = lastIndexOfRe(text, /CALENDÁRIOS? PAROQUIAL DE MISSAS/i);
  const end =
    endMarker > start
      ? endMarker
      : text.search(/REUNIÕES E\/OU ENCONTROS PERMANENTES/i);
  const section =
    start >= 0
      ? text.slice(start, end > start ? end : undefined)
      : text;

  const out: ContatoImport[] = [];
  const seen = new Set<string>();
  let ordem = 0;
  let match: RegExpExecArray | null;
  ENTRY_RE.lastIndex = 0;
  while ((match = ENTRY_RE.exec(section)) !== null) {
    const papelRaw = match[1].replace(/\s*\([^)]*\)\s*$/, "").trim();
    const papel = mapPapel(papelRaw);
    const { nome, nome2 } = splitNames(match[2]);
    if (!nome || nome.length < 3) continue;
    if (/^casal/i.test(nome)) continue;
    const ddd = match[3] || "98";
    const { telefone, telefone2 } = parsePhones(`${ddd} ${match[4]}`);
    const ctx = detectContext(section.slice(0, match.index));
    const key = `${fold(nome)}|${fold(nome2)}|${papel ?? ""}|${ctx.comunidade_slug ?? ""}|${ctx.segmento_slug ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    ordem += 1;
    out.push({
      nome,
      nome2,
      papel,
      telefone,
      telefone2,
      comunidade_slug: ctx.comunidade_slug,
      segmento_slug: ctx.segmento_slug,
      ordem,
    });
  }

  // Clero paroquial: mandato vigente Administrador até 31/jan/2027;
  // histórico Pároco encerrado em jan/2026 (edição 2027 sem Pároco vigente).
  const clergy: ContatoImport[] = [
    {
      nome: "Pe. Crizantonio da Conceição Silva",
      nome2: "",
      papel: "Administrador",
      telefone: normalizeTelefone("98988155607"),
      telefone2: null,
      comunidade_slug: null,
      segmento_slug: null,
      ordem: 1,
      provisao_inicio: "2026-01-01",
      provisao_fim: "2027-01-31",
    },
    {
      nome: "Pe. Crizantonio da Conceição Silva",
      nome2: "",
      papel: "Pároco",
      telefone: normalizeTelefone("98988155607"),
      telefone2: null,
      comunidade_slug: null,
      segmento_slug: null,
      ordem: 0,
      provisao_inicio: null,
      provisao_fim: "2026-01-01",
    },
    {
      nome: "Pe. Ailton César Alves de Sousa",
      nome2: "",
      papel: "Vigário",
      telefone: null,
      telefone2: null,
      comunidade_slug: null,
      segmento_slug: null,
      ordem: 2,
      provisao_inicio: null,
      provisao_fim: null,
    },
    {
      nome: "Diác. Jondauto Ferreira Maia",
      nome2: "",
      papel: "Diácono",
      telefone: null,
      telefone2: null,
      comunidade_slug: null,
      segmento_slug: null,
      ordem: 3,
      provisao_inicio: null,
      provisao_fim: null,
    },
  ];
  return [...clergy, ...out];
}

async function loadExtractText(): Promise<string> {
  const primary = path.join(
    process.cwd(),
    "data",
    "anuario-2026-extract.txt",
  );
  try {
    return await readFile(primary, "utf8");
  } catch {
    /* fall through to temp extract from offline PDF parse */
  }
  const fallback = path.join(
    process.env.USERPROFILE ?? "",
    "AppData",
    "Local",
    "Temp",
    "pdf-extract-anuario",
    "out.txt",
  );
  try {
    return await readFile(/*turbopackIgnore: true*/ fallback, "utf8");
  } catch {
    throw new Error(
      "Texto do Anuário 2026 não encontrado (data/anuario-2026-extract.txt)",
    );
  }
}

export async function importDiretorioGradesFromPdf2026(edicaoId: string) {
  const [comunidades, segmentos, contatosAtivos, gradesAtivas] =
    await Promise.all([
      listComunidades(),
      listSegmentos(),
      sql<Record<string, unknown>>(
        `select * from contato_diretorio
         where edicao_id = $1 and arquivado_em is null`,
        [edicaoId],
      ),
      sql<Record<string, unknown>>(
        `select * from grade_recorrente
         where edicao_id = $1 and arquivado_em is null`,
        [edicaoId],
      ),
    ]);

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(process.cwd(), ".data", "backups");
  await mkdir(backupDir, { recursive: true });
  const backupPath = path.join(
    backupDir,
    `edicao-2027-diretorio-grades-${stamp}.json`,
  );
  await writeFile(
    backupPath,
    JSON.stringify(
      {
        edicao_id: edicaoId,
        backed_up_at: new Date().toISOString(),
        contatos: contatosAtivos,
        grades: gradesAtivas,
      },
      null,
      2,
    ),
    "utf8",
  );

  await sql(
    `update contato_diretorio
     set arquivado_em = coalesce(arquivado_em, now())
     where edicao_id = $1 and arquivado_em is null`,
    [edicaoId],
  );
  await sql(
    `update grade_recorrente
     set arquivado_em = coalesce(arquivado_em, now())
     where edicao_id = $1 and arquivado_em is null`,
    [edicaoId],
  );

  const comBySlug = new Map(comunidades.map((c) => [c.slug, c.id]));
  const segBySlug = new Map(segmentos.map((s) => [s.slug, s.id]));

  const extract = await loadExtractText();
  const contatos = parseContatosFromExtract(extract);

  for (const c of contatos) {
    await sql(
      `insert into contato_diretorio
        (edicao_id, nome, nome2, papel, telefone, telefone2, comunidade_id,
         segmento_id, ordem, provisao_inicio, provisao_fim,
         revisado_em, revisado_por)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date, $11::date,
               null, null)`,
      [
        edicaoId,
        c.nome,
        c.nome2,
        c.papel,
        c.telefone,
        c.telefone2,
        c.comunidade_slug ? (comBySlug.get(c.comunidade_slug) ?? null) : null,
        c.segmento_slug ? (segBySlug.get(c.segmento_slug) ?? null) : null,
        c.ordem,
        c.provisao_inicio ?? null,
        c.provisao_fim ?? null,
      ],
    );
  }

  for (const g of ALL_GRADES_2026) {
    await sql(
      `insert into grade_recorrente
        (edicao_id, tipo, titulo, regra, horario, horario_fim, local,
         comunidade_id, segmento_id, celebrante, observacoes, ordem,
         revisado_em, revisado_por)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, null, null)`,
      [
        edicaoId,
        g.tipo,
        g.titulo,
        g.regra,
        g.horario,
        g.horario_fim,
        g.local,
        g.comunidade_slug ? (comBySlug.get(g.comunidade_slug) ?? null) : null,
        g.segmento_slug ? (segBySlug.get(g.segmento_slug) ?? null) : null,
        g.celebrante,
        g.observacoes,
        g.ordem,
      ],
    );
  }

  return {
    backupPath,
    contatos: contatos.length,
    grades: ALL_GRADES_2026.length,
  };
}
