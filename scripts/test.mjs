// Roda o vitest com a letra da unidade em maiúscula no cwd.
// No Windows, um cwd como "c:\..." (minúscula, comum no VS Code) faz o vitest carregar
// duas instâncias do módulo e todas as suítes falham com "reading 'config'".
import { spawnSync } from "node:child_process";
import path from "node:path";

const cwd = process.cwd().replace(/^([a-z]):/, (_, letra) => `${letra.toUpperCase()}:`);
const vitest = path.join(cwd, "node_modules", "vitest", "vitest.mjs");
const r = spawnSync(process.execPath, [vitest, "run", ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(r.status ?? 1);
