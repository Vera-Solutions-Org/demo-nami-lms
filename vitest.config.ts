import { defineConfig } from "vitest/config";

// Unit tests cover pure logic in lib/ only: fast, no database, no network.
// The Stop hook runs these, so they must stay quick.
export default defineConfig({
  test: {
    include: ["lib/**/*.test.ts"],
    environment: "node",
  },
});
