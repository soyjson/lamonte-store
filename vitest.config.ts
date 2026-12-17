import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    dir: "./src",
    environment: "node",
    include: ["**/*.{test,spec}.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    restoreMocks: true,
    clearMocks: true,
  },
});
