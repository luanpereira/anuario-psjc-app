/**
 * Backup + importa o calendário paroquial 2027 a partir do extract do DOCX.
 * Datas/títulos já existentes são desconsiderados (sem duplicar).
 *
 *   npx tsx scripts/import-calendario-2027.mts
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

const YEAR = 2027;

const MONTHS: Record<string, number> = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  março: 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12,
};

type ParsedEvent = {
  data_inicio: string;
  data_fim: string | null;
  titulo: string;
  horario: string;
  horario_fim: string;
  local: string | null;
  descricao: string | null;
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function ymd(year: number, month: number, day: number) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function normalizeKey(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function cleanTitle(raw: string): string {
  let t = raw
    .replace(/\s+/g, " ")
    .replace(/[.;,\s]+$/g, "")
    .trim();
  // Remove trailing schedule notes that belong in horario
  return t;
}

/** Extrai horário HH:MM e opcional fim a partir do texto. */
function extractHorarios(text: string): {
  cleaned: string;
  horario: string;
  horario_fim: string;
} {
  let horario = "";
  let horario_fim = "";
  let cleaned = text;

  // "das 16h às 18h" / "das 8h30 às 11h" / "14h às 17h30"
  const range =
    /\b(?:das?\s+)?(\d{1,2})h(?:(\d{2}))?\s*(?:às|as|a|até|-)\s*(\d{1,2})h(?:(\d{2}))?\b/i.exec(
      text,
    );
  if (range) {
    horario = `${pad2(Number(range[1]))}:${range[2] ?? "00"}`;
    horario_fim = `${pad2(Number(range[3]))}:${range[4] ?? "00"}`;
  } else {
    // "às 19h30" / "19h" / ", 20h"
    const single =
      /(?:às|as|,|\s)(\d{1,2})h(?:(\d{2}))?\b/i.exec(text) ??
      /^(\d{1,2})h(?:(\d{2}))?\b/i.exec(text);
    if (single) {
      horario = `${pad2(Number(single[1]))}:${single[2] ?? "00"}`;
    }
  }

  cleaned = cleaned
    .replace(
      /\b(?:das?\s+)?\d{1,2}h(?:\d{2})?\s*(?:às|as|a|até|-)\s*\d{1,2}h(?:\d{2})?\b/gi,
      "",
    )
    .replace(/\b(?:às|as)\s*\d{1,2}h(?:\d{2})?\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/[;,:.\s-]+$/g, "")
    .trim();

  return { cleaned, horario, horario_fim };
}

function extractLocal(text: string): { cleaned: string; local: string | null } {
  // Só extrai local quando o título permanece significativo (≥12 chars)
  // e o trecho final é um lugar curto (evita cortar "Encontro nas famílias…").
  const m =
    /^(.*?),\s*((?:na|no)\s+(?:Igreja\s+)?(?:Matriz|Comunidade|Sala|Salão|Casa|Centro|Largo|Capela|Resid\.|Residencial|Paróquia|Ginásio)[^:]*)$/i.exec(
      text,
    ) ?? /,\s*(local:\s*[^:]+)$/i.exec(text);
  if (m) {
    const cleaned = (m[1] ?? text.slice(0, m.index)).replace(/[;,:.\s-]+$/g, "").trim();
    const local = (m[2] ?? m[1]).replace(/[.;]+$/g, "").trim();
    if (cleaned.length >= 12 && local.length >= 3 && local.length <= 100) {
      return { cleaned, local };
    }
  }
  return { cleaned: text, local: null };
}

function isNoiseLine(line: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (/^salas?\s+\d/i.test(t)) return true;
  if (/^salão,/i.test(t)) return true;
  if (/^catequese no centro de pastoral/i.test(t)) return true;
  if (/^observações:/i.test(t)) return true;
  if (/^pauta:/i.test(t)) return true;
  if (/^dia\s+\d{1,2}\s*-/i.test(t) && t.length < 80) {
    // "Dia 13 - Procissão..." is a sub-item under a range — keep as event body
    return false;
  }
  return false;
}

function isMonthHeader(line: string): number | null {
  const m = /^\s*(janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s*:?\s*$/i.exec(
    line.trim(),
  );
  if (!m) return null;
  const key = normalizeKey(m[1]).replace("ç", "c");
  return MONTHS[key] ?? MONTHS[m[1].toLowerCase()] ?? null;
}

type DayMatch =
  | { kind: "single"; day: number; rest: string }
  | { kind: "range"; dayStart: number; dayEnd: number; rest: string }
  | { kind: "cross"; monthStart: number; dayStart: number; monthEnd: number; dayEnd: number; rest: string };

function matchDayLine(line: string): DayMatch | null {
  const t = line.trim();

  // 02/02 a 01/03: ...
  let m =
    /^(\d{1,2})\/(\d{1,2})\s*a\s*(\d{1,2})\/(\d{1,2})\s*[:\-–]?\s*(.*)$/i.exec(t);
  if (m) {
    return {
      kind: "cross",
      dayStart: Number(m[1]),
      monthStart: Number(m[2]),
      dayEnd: Number(m[3]),
      monthEnd: Number(m[4]),
      rest: m[5].trim(),
    };
  }

  // 01 a 04 - ... / 22 a 24: ...
  m = /^(\d{1,2})\s*a\s*(\d{1,2})\s*[:\-–]?\s*(.*)$/i.exec(t);
  if (m) {
    return {
      kind: "range",
      dayStart: Number(m[1]),
      dayEnd: Number(m[2]),
      rest: m[3].trim(),
    };
  }

  // 14 e 15 - ...
  m = /^(\d{1,2})\s*e\s*(\d{1,2})\s*[:\-–]?\s*(.*)$/i.exec(t);
  if (m) {
    return {
      kind: "range",
      dayStart: Number(m[1]),
      dayEnd: Number(m[2]),
      rest: m[3].trim(),
    };
  }

  // 1° (sex): ... / 06 (qua): ... / 10 (qui) - ...
  m =
    /^(\d{1,2})[º°]?\s*\(([a-zà-ú.]{2,5})\)\s*[:\-–.]?\s*(.*)$/i.exec(t);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 31) {
    return { kind: "single", day: Number(m[1]), rest: m[3].trim() };
  }

  // 17 - Reunião... / 10: algo... (sem dia da semana; exige : ou hífen)
  m = /^(\d{1,2})\s*[:\-–]\s*(.+)$/i.exec(t);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 31) {
    return { kind: "single", day: Number(m[1]), rest: m[2].trim() };
  }

  return null;
}

function finalizeEvent(
  rawTitle: string,
  data_inicio: string,
  data_fim: string | null,
): ParsedEvent | null {
  let text = cleanTitle(rawTitle);
  if (!text || text.length < 2) return null;
  if (/^catequese no centro/i.test(text)) return null;
  if (/^salas?\s+\d/i.test(text)) return null;

  const hor = extractHorarios(text);
  const loc = extractLocal(hor.cleaned);
  let titulo = loc.cleaned || hor.cleaned || text;
  titulo = titulo.replace(/^[–\-:\s]+/, "").replace(/\s+/g, " ").trim();
  if (titulo.length < 2) titulo = text;
  if (titulo.length > 200) titulo = titulo.slice(0, 197) + "…";

  return {
    data_inicio,
    data_fim:
      data_fim && data_fim !== data_inicio ? data_fim : null,
    titulo,
    horario: hor.horario,
    horario_fim: hor.horario_fim,
    local: loc.local,
    descricao: null,
  };
}

function parseCalendario(fullText: string): ParsedEvent[] {
  const startMarker = /X\s*[–—-]\s*CALEND[ÁA]RIO PAROQUIAL DE ATIVIDADES DE 2027/i;
  const endMarker = /Janeiro\s*[–—-]\s*2028/i;
  const startIdx = fullText.search(startMarker);
  if (startIdx < 0) throw new Error("Seção do calendário 2027 não encontrada");
  let section = fullText.slice(startIdx);
  const endIdx = section.search(endMarker);
  if (endIdx > 0) section = section.slice(0, endIdx);

  const lines = section.split(/\r?\n/);
  const events: ParsedEvent[] = [];
  let month = 0;
  let currentDay: number | null = null;
  let currentEnd: number | null = null;
  let currentCross: {
    monthStart: number;
    dayStart: number;
    monthEnd: number;
    dayEnd: number;
  } | null = null;

  const pushRest = (rest: string) => {
    if (!rest || isNoiseLine(rest)) return;
    // Multiple items on one line separated by ";" are rare; keep whole rest as one title
    if (currentCross) {
      const ev = finalizeEvent(
        rest,
        ymd(YEAR, currentCross.monthStart, currentCross.dayStart),
        ymd(YEAR, currentCross.monthEnd, currentCross.dayEnd),
      );
      if (ev) events.push(ev);
      return;
    }
    if (!month || currentDay == null) return;
    const start = ymd(YEAR, month, currentDay);
    const end =
      currentEnd != null && currentEnd !== currentDay
        ? ymd(YEAR, month, currentEnd)
        : null;
    const ev = finalizeEvent(rest, start, end);
    if (ev) events.push(ev);
  };

  for (const raw of lines) {
    const line = raw.replace(/\u00a0/g, " ").trimEnd();
    const trimmed = line.trim();
    if (!trimmed) continue;

    const mh = isMonthHeader(trimmed);
    if (mh != null) {
      month = mh;
      currentDay = null;
      currentEnd = null;
      currentCross = null;
      continue;
    }

    if (!month) continue;
    if (/^observações:/i.test(trimmed)) break;

    const day = matchDayLine(trimmed);
    if (day) {
      if (day.kind === "cross") {
        currentCross = {
          monthStart: day.monthStart,
          dayStart: day.dayStart,
          monthEnd: day.monthEnd,
          dayEnd: day.dayEnd,
        };
        currentDay = day.dayStart;
        currentEnd = null;
        month = day.monthStart;
        pushRest(day.rest);
      } else if (day.kind === "range") {
        currentCross = null;
        currentDay = day.dayStart;
        currentEnd = day.dayEnd;
        pushRest(day.rest);
      } else {
        currentCross = null;
        currentDay = day.day;
        currentEnd = null;
        pushRest(day.rest);
      }
      continue;
    }

    // Continuation lines under current day
    if (currentDay != null || currentCross) {
      if (isNoiseLine(trimmed)) continue;
      // "Dia 13 - Procissão..." under a range
      const sub = /^Dia\s+(\d{1,2})\s*[-–:]\s*(.+)$/i.exec(trimmed);
      if (sub && month) {
        const ev = finalizeEvent(
          sub[2],
          ymd(YEAR, month, Number(sub[1])),
          null,
        );
        if (ev) events.push(ev);
        continue;
      }
      pushRest(trimmed);
    }
  }

  // Deduplicate by date+title within the parse
  const seen = new Set<string>();
  const unique: ParsedEvent[] = [];
  for (const ev of events) {
    const key = `${ev.data_inicio}|${ev.data_fim ?? ""}|${normalizeKey(ev.titulo)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(ev);
  }
  return unique;
}

async function main() {
  const extractPath = path.join(
    process.cwd(),
    "data",
    "calendario-2027-extract.txt",
  );
  const text = await readFile(extractPath, "utf8");
  const parsed = parseCalendario(text);
  console.log(`parsed ${parsed.length} events from extract`);

  const dataDir = path.join(process.cwd(), ".data", "pglite");
  const db = await PGlite.create(dataDir);

  const edicao = await db.query<{ id: string; ano: number; status: string }>(
    `select id, ano, status::text as status from edicao where ano = $1 order by case when status = 'aberto' then 0 else 1 end limit 1`,
    [YEAR],
  );
  const edicaoId = edicao.rows[0]?.id;
  if (!edicaoId) {
    await db.close();
    throw new Error("Edição 2027 não encontrada");
  }
  console.log(`edicao 2027: ${edicaoId} (${edicao.rows[0]?.status})`);

  const existing = await db.query<{
    id: string;
    data_inicio: string;
    titulo: string;
  }>(
    `select id, data_inicio::text as data_inicio, titulo
     from evento
     where edicao_id = $1 and arquivado_em is null`,
    [edicaoId],
  );

  const backupDir = path.join(process.cwd(), ".data", "backups");
  await mkdir(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join(
    backupDir,
    `eventos-2027-pre-calendario-${stamp}.json`,
  );
  await writeFile(
    backupPath,
    JSON.stringify(
      {
        edicao_id: edicaoId,
        backed_up_at: new Date().toISOString(),
        eventos: existing.rows,
      },
      null,
      2,
    ),
    "utf8",
  );
  console.log(`backup: ${backupPath} (${existing.rows.length} eventos)`);

  // Desconsidera duplicatas: mesma data_inicio (+ data_fim) + título normalizado.
  const existingKeys = new Set(
    existing.rows.map((r) => {
      const start = String(r.data_inicio).slice(0, 10);
      return `${start}||${normalizeKey(String(r.titulo))}`;
    }),
  );

  let inserted = 0;
  let skippedDuplicate = 0;
  let ordem = existing.rows.length;

  for (const ev of parsed) {
    const titleKey = `${ev.data_inicio}|${ev.data_fim ?? ""}|${normalizeKey(ev.titulo)}`;

    if (existingKeys.has(titleKey)) {
      skippedDuplicate += 1;
      continue;
    }

    await db.query(
      `insert into evento
        (edicao_id, titulo, descricao, data_inicio, data_fim, horario, horario_fim,
         local, comunidade_id, segmento_id, ordem)
       values ($1, $2, $3, $4::date, $5::date, $6, $7, $8, null, null, $9)`,
      [
        edicaoId,
        ev.titulo,
        ev.descricao,
        ev.data_inicio,
        ev.data_fim,
        ev.horario,
        ev.horario_fim,
        ev.local,
        ordem++,
      ],
    );
    existingKeys.add(titleKey);
    inserted += 1;
  }

  const after = await db.query<{ c: number }>(
    `select count(*)::int as c from evento where edicao_id = $1 and arquivado_em is null`,
    [edicaoId],
  );

  await db.close();

  console.log(
    JSON.stringify(
      {
        inserted,
        skipped_duplicate: skippedDuplicate,
        parsed: parsed.length,
        total_eventos_edicao: after.rows[0]?.c ?? 0,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
