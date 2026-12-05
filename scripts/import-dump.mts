/**
 * Importa um dump JSON (export-local-dump) no Postgres de DATABASE_URL.
 * Uso: npx tsx scripts/import-dump.mts .data/exports/anuario-dump-….json
 *
 * Requer schema já migrado (npm run migrate / build). Substitui o conteúdo
 * das tabelas listadas, preservando UUIDs do dump.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const TABLES = [
  "paroquia",
  "comunidade",
  "segmento",
  "segmento_comunidade",
  "edicao",
  "pagina_conteudo",
  "contato_diretorio",
  "grade_recorrente",
  "evento",
  "local_sugerido",
] as const;

/** Ordem de limpeza (filhos antes dos pais). */
const DELETE_ORDER = [
  "evento",
  "grade_recorrente",
  "contato_diretorio",
  "pagina_conteudo",
  "local_sugerido",
  "segmento_comunidade",
  "edicao",
  "segmento",
  "comunidade",
  "paroquia",
] as const;

type DumpFile = {
  exported_at?: string;
  tables: Record<string, Record<string, unknown>[]>;
};

function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (value instanceof Date) return `'${value.toISOString()}'`;
  if (typeof value === "object") {
    return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
  }
  const text = String(value);
  // Datas ISO vindas do JSON
  return `'${text.replace(/'/g, "''")}'`;
}

async function main() {
  const dumpArg = process.argv[2];
  if (!dumpArg) {
    console.error(
      "Uso: npx tsx scripts/import-dump.mts <caminho-do-dump.json>",
    );
    process.exit(1);
  }

  const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
  if (!databaseUrl) {
    console.error("DATABASE_URL é obrigatório para importar no Postgres.");
    process.exit(1);
  }

  const dumpPath = path.resolve(dumpArg);
  const raw = JSON.parse(await readFile(dumpPath, "utf8")) as DumpFile;
  if (!raw.tables || typeof raw.tables !== "object") {
    throw new Error("Dump inválido: falta tables");
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    await client.query("BEGIN");

    for (const table of DELETE_ORDER) {
      await client.query(`DELETE FROM ${table}`);
      console.log(`cleared ${table}`);
    }

    for (const table of TABLES) {
      const rows = raw.tables[table] ?? [];
      if (rows.length === 0) {
        console.log(`${table}: 0 rows`);
        continue;
      }

      const columns = Object.keys(rows[0]);
      const colList = columns.map((c) => `"${c}"`).join(", ");

      for (const row of rows) {
        const values = columns.map((c) => sqlLiteral(row[c])).join(", ");
        await client.query(
          `INSERT INTO ${table} (${colList}) VALUES (${values})`,
        );
      }
      console.log(`${table}: inserted ${rows.length}`);
    }

    await client.query("COMMIT");
    console.log(`import ok from ${dumpPath}`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
