// Compila o pacote Sites em Windows ou Linux com prazo e estado temporário dentro do projeto.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

// Prepara os diretórios locais sem depender de Bash ou alterar a pasta pessoal do usuário.
const root = fileURLToPath(new URL("../", import.meta.url));
const runtime = resolve(root, ".sites-runtime");
mkdirSync(resolve(runtime, "wrangler"), { recursive: true });
const environment = {
  ...process.env,
  WRANGLER_SEND_METRICS: "false",
  WRANGLER_WRITE_LOGS: "false",
  WRANGLER_LOG_PATH: resolve(runtime, "wrangler/build.log"),
  MINIFLARE_REGISTRY_PATH: resolve(runtime, "wrangler/registry"),
  WRANGLER_REGISTRY_PATH: resolve(runtime, "wrangler/registry"),
  RAYON_NUM_THREADS: process.env.RAYON_NUM_THREADS || "2",
};
// Garante que a compilação do Sites preserve seus bindings e integração de hospedagem.
delete environment.DEPLOY_TARGET;
const result = spawnSync(process.execPath, [resolve(root, "node_modules/vinext/dist/cli.js"), "build"], {
  cwd: root, env: environment, stdio: "inherit", timeout: 600_000, windowsHide: true,
});
// Propaga falhas e limites de tempo para impedir o empacotamento de uma compilação incompleta.
if (result.error) throw result.error;
process.exit(result.status ?? 1);
