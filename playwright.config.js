import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: "http://127.0.0.1:8787",
    channel: process.env.CI ? "chromium" : "chrome",
  },
  webServer: {
    command: "npm run preview -- --port 8787 --ip 127.0.0.1",
    url: "http://127.0.0.1:8787",
    timeout: 90000,
  },
});
