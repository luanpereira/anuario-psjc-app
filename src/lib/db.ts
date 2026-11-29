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
  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}
