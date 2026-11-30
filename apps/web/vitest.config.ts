import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
export default defineConfig({
  plugins: [react()], // compiles JSX for tests (the app's tsconfig keeps jsx:"preserve" for Next)
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: { environment: "jsdom", setupFiles: ["./tests/setup.ts"], include: ["tests/**/*.test.{ts,tsx}"], css: false },
});
