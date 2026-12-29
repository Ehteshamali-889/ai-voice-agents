import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:3100", channel: "chrome" },
  webServer: {
    command: "pnpm exec next start -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    env: {
      ADMIN_PASSWORD: "e2e-only-password",
      SESSION_SECRET: "e2e-session-secret-0123456789abcdef",
      WORKER_SHARED_SECRET: "e2e-worker-secret-0123456789abcdef",
      STORE_FILE: ".data/e2e.json",
    },
  },
});
