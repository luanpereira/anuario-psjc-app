import { readdir, readFile } from "node:fs/promises";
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
];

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
];

const url = process.env.DATABASE_URL?.trim() ?? "";
const files = (await readdir("migrations").catch(() => []))
  .filter((f) => f.endsWith(".sql"))
  .sort();
if (url === "" || files.length === 0) {
  console.log("migrate: nothing to do");
  process.exit(0);
}
// The session lock needs a direct connection: DATABASE_URL may go through a
// transaction pooler, which would keep the lock after this script exits.
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url,
});
await client.connect();
try {
  await client.query("set lock_timeout = '60s'");
  await client.query("select pg_advisory_lock(7272741)");
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set(
    (await client.query("select name from schema_migrations")).rows.map(
      (r) => r.name,
    ),
  );
  for (const file of files.filter((f) => !done.has(f))) {
    await client.query("begin");
    try {
      await client.query(await readFile(`migrations/${file}`, "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [
        file,
      ]);
      await client.query("commit");
      console.log(`migrate: applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }

  // Heal idempotente: revisão (010) + provisão clero (011).
  await client.query(`
    ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS revisado_em TIMESTAMPTZ;
    ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS revisado_por TEXT;
    ALTER TABLE grade_recorrente ADD COLUMN IF NOT EXISTS revisado_em TIMESTAMPTZ;
    ALTER TABLE grade_recorrente ADD COLUMN IF NOT EXISTS revisado_por TEXT;
    ALTER TABLE evento ADD COLUMN IF NOT EXISTS revisado_em TIMESTAMPTZ;
    ALTER TABLE evento ADD COLUMN IF NOT EXISTS revisado_por TEXT;
    ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS provisao_inicio DATE;
    ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS provisao_fim DATE;
  `);
  await client.query(`
    UPDATE contato_diretorio
    SET papel = 'Administrador',
        provisao_inicio = '2026-01-01',
        provisao_fim = '2027-01-31'
    WHERE nome ILIKE '%Crizantonio%'
      AND papel = 'Pároco'
      AND arquivado_em IS NULL
      AND provisao_inicio IS NULL
      AND provisao_fim IS NULL;
  `);
  console.log("migrate: ensured revisao + provisao columns");

  // Bootstrap: carrega data/bootstrap-dump.json.
  // BOOTSTRAP_FORCE=1 força sobre seed/conteúdo antigo.
  // Default: 1ª carga (sem marker) ou banco vazio.
  const dumpPath = path.join(process.cwd(), "data", "bootstrap-dump.json");
  let dumpRaw = null;
  try {
    dumpRaw = await readFile(dumpPath, "utf8");
  } catch {
    dumpRaw = null;
  }
  if (dumpRaw) {
    // BOOTSTRAP_FORCE=1 → sempre reaplica o dump (força sobre seed/conteúdo antigo).
    // Default: aplica se vazio OU se ainda não há marker (1ª carga do dump).
    // BOOTSTRAP_FORCE=0 → só se o banco estiver vazio.
    const forceEnv = (process.env.BOOTSTRAP_FORCE ?? "").trim().toLowerCase();
    const marker = "bootstrap_dump_v1";
    const already = await client.query(
      "select 1 from schema_migrations where name = $1 limit 1",
      [marker],
    );
    const contacts = await client.query(
      "select count(*)::int as c from contato_diretorio where arquivado_em is null",
    );
    const events = await client.query(
      "select count(*)::int as c from evento where arquivado_em is null",
    );
    const empty =
      (contacts.rows[0]?.c ?? 0) === 0 && (events.rows[0]?.c ?? 0) === 0;
    const run =
      forceEnv === "1" || forceEnv === "true"
        ? true
        : forceEnv === "0" || forceEnv === "false"
          ? empty
          : empty || already.rows.length === 0;

    if (run) {
      const dump = JSON.parse(dumpRaw);
      await client.query("begin");
      try {
        for (const table of DELETE_ORDER) {
          await client.query(`delete from ${table}`);
        }
        for (const table of TABLES) {
          const rows = dump.tables?.[table] ?? [];
          if (rows.length === 0) continue;
          const columns = Object.keys(rows[0]);
          const colList = columns.map((c) => `"${c}"`).join(", ");
          const placeholders = columns
            .map((_, i) => `$${i + 1}`)
            .join(", ");
          for (const row of rows) {
            await client.query(
              `insert into ${table} (${colList}) values (${placeholders})`,
              columns.map((c) => row[c]),
            );
          }
          console.log(`migrate: bootstrap ${table} (${rows.length})`);
        }
        await client.query(
          "insert into schema_migrations (name) values ($1) on conflict (name) do nothing",
          [marker],
        );
        await client.query("commit");
        console.log("migrate: bootstrap-dump applied (forced over seed)");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    } else {
      console.log(
        `migrate: bootstrap skipped (force=${forceEnv}, marker=${already.rows.length > 0}, empty=${empty})`,
      );
    }
  }
} finally {
  await client.end();
}
