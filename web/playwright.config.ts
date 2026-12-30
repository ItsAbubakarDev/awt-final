import { defineConfig, devices } from "@playwright/test";

const API_PORT = 4100;
const WEB_PORT = 3100;

/** E2E: starts a fresh API (its own SQLite file) and the built Next.js app on separate ports. */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  reporter: [["list"]],
  workers: 1,
  use: { baseURL: `http://localhost:${WEB_PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run seed && npm start",
      cwd: "../api",
      url: `http://localhost:${API_PORT}/api/v1/health`,
      env: { PORT: String(API_PORT), DB_FILE: "./data/e2e.db", JWT_SECRET: "e2e-secret" },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npm run build && npx next start -p ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}`,
      env: {
        API_BASE_URL: `http://localhost:${API_PORT}/api/v1`,
        NEXTAUTH_URL: `http://localhost:${WEB_PORT}`,
        NEXTAUTH_SECRET: "e2e-nextauth-secret-0123456789",
      },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
