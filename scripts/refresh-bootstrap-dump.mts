/**
 * Atualiza data/bootstrap-dump.json a partir do PGlite local.
 * Uso: npx tsx scripts/refresh-bootstrap-dump.mts
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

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

async function main() {
  const dataDir = path.join(process.cwd(), ".data", "pglite");
  const db = await PGlite.create(dataDir);

  const softDelete = new Set([
    "contato_diretorio",
    "grade_recorrente",
    "evento",
    "pagina_conteudo",
  ]);

  const tables: Record<string, Record<string, unknown>[]> = {};
  for (const table of TABLES) {
    const sql = softDelete.has(table)
      ? `select * from ${table} where arquivado_em is null`
      : `select * from ${table}`;
    const result = await db.query(sql);
    tables[table] = result.rows as Record<string, unknown>[];
    console.log(`${table}: ${tables[table].length}`);
  }
  await db.close();

  const outPath = path.join(process.cwd(), "data", "bootstrap-dump.json");
  const payload = {
    exported_at: new Date().toISOString(),
    source: "pglite",
    tables,
  };
  await writeFile(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`wrote ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
