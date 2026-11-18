import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The SDK on its own: an injected fetch, no database, no server.
    include: ["test/**/*.test.ts"],
    // The same two values in every package's vitest config.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
