import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const local = process.platform === "win32" ? ".venv\\Scripts\\python.exe" : ".venv/bin/python";
const python = existsSync("../backend/" + local) ? local : "python";

export default defineConfig({
  testDir: "./tests",
  outputDir: "../output/playwright/test-results",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 12000 },
  use: { baseURL: "http://127.0.0.1:15173", locale: "pt-PT", trace: "retain-on-failure" },
  webServer: [
    {
      command: python + " servidor_testes.py",
      cwd: "../backend",
      url: "http://127.0.0.1:18000/api/catalogo/edicoes/pesquisa/",
      timeout: 180000,
    },
    {
      command: "npm run dev -- --port 15173 --host 127.0.0.1",
      env: { BACKEND_URL: "http://127.0.0.1:18000", VITE_CACHE_DIR: "node_modules/.vite-tests" },
      url: "http://127.0.0.1:15173",
      timeout: 180000,
    },
  ],
});
