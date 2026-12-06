import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Explicit local smoke only. Start FastAPI with PITCHAPI_ENABLED=false and
// AI_ENABLED=false; never include this network suite in ordinary unit discovery.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: { environment: "node", include: ["tests/core-backend.integration.ts", "tests/simulation-backend.integration.ts", "tests/advisory-backend.integration.ts", "tests/acceptance-backend.integration.ts"], testTimeout: 20000 },
});
