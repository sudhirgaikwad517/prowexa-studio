// npm run blog:dry-run -> writes one real draft with the Claude API, publishes nothing, sends no email.
// Needs ANTHROPIC_API_KEY and DATABASE_URL in .env. On the server use instead:
//   docker compose exec app node server.mjs --blog-dry-run
import { spawnSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outfile = path.join(root, "node_modules/.cache/blog-agent/server.mjs");
await build({
  entryPoints: [path.join(root, "server/index.ts")],
  outfile,
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  external: ["pg-native"],
  logLevel: "warning",
  banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
});
const run = spawnSync(process.execPath, [outfile, "--blog-dry-run"], {
  stdio: "inherit",
  env: { ...process.env, SCHEMA_FILE: path.join(root, "db/schema.sql"), DIST_DIR: path.join(root, "dist") },
});
process.exit(run.status ?? 1);
