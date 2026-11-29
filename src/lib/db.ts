import { mkdir, readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const localDataDir = ".data/pglite";

let pool: pg.Pool | undefined;

type GlobalPglite = typeof globalThis & {
  __anuarioPglite?: Promise<PGlite>;
};

const globalForDb = globalThis as GlobalPglite;

export function usingLocalDatabase(): boolean {
  return databaseUrl === "";
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await pool.query(text, params)).rows as T[];
  }
  // Persist on disk + cache on globalThis so Auth.js route handlers and RSC
  // share one DB (in-memory PGlite was a new empty instance per bundle).
  globalForDb.__anuarioPglite ??= startLocal().catch((error: unknown) => {
    globalForDb.__anuarioPglite = undefined;
    throw error;
  });
  return (await (await globalForDb.__anuarioPglite).query<T>(text, params))
    .rows;
}

async function startLocal(): Promise<PGlite> {
  await mkdir(localDataDir, { recursive: true });
  const db = await PGlite.create(localDataDir);
  await applyLocalMigrations(db);
  return db;
}

/** Apply each migration once (same idea as scripts/migrate.mjs). */
async function applyLocalMigrations(db: PGlite) {
  await db.exec(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `);

  const applied = new Set(
    (
      await db.query<{ name: string }>("select name from schema_migrations")
    ).rows.map((r) => r.name),
  );

  // Existing local DBs predate schema_migrations: mark already-present
  // foundation files so we don't re-seed against an old CHECK constraint.
  if (applied.size === 0) {
    const existing = await db.query<{ n: number }>(
      `select count(*)::int as n from information_schema.tables
       where table_schema = 'public' and table_name = 'edicao'`,
    );
    if ((existing.rows[0]?.n ?? 0) > 0) {
      for (const name of [
        "001_schema.sql",
        "002_seed.sql",
        "003_edicao_locais.sql",
        "004_campos_inteligentes.sql",
      ]) {
        await db.query(
          "insert into schema_migrations (name) values ($1) on conflict do nothing",
          [name],
        );
        applied.add(name);
      }
    }
  }

  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
    await db.query("insert into schema_migrations (name) values ($1)", [file]);
  }
}
