import { sql } from "../src/lib/db.ts";
import { importDiretorioGradesFromPdf2026 } from "../src/lib/import-2026.ts";

async function main() {
  const rows = await sql<{ id: string; ano: number }>(
    "select id, ano from edicao where ano = 2027 limit 1",
  );
  if (!rows[0]) {
    console.error("Edição 2027 não encontrada");
    process.exit(1);
  }
  const result = await importDiretorioGradesFromPdf2026(rows[0].id);
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
