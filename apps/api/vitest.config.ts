import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    environment: "node", include: ["tests/**/*.test.ts"], testTimeout: 30_000, hookTimeout: 120_000,
    env: {
      NODE_ENV: "test", MONGODB_URI: "mongodb://127.0.0.1:27017/unused",
      JWT_ACCESS_SECRET: "test-access-secret-test-access-secret-1234",
      CORS_ORIGINS: "http://localhost:3000", WEB_URL: "http://localhost:3000",
    },
  },
});
