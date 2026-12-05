/**
 * Backup + import diretório/grades do Anuário 2026 na edição 2027.
 * Preferir o botão no painel; este script é o equivalente CLI.
 *
 *   npx tsx scripts/run-import-2026.mts
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const result = spawnSync(
  process.execPath,
  ["--import", "tsx", path.join(dir, "run-import-2026.mts")],
  { stdio: "inherit", shell: true },
);
process.exit(result.status ?? 1);
