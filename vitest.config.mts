import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Two kinds of fast tests. The Stop hook runs both, so they must stay quick.
//   unit: pure rules in lib/domain. No database.
//   data: lib/data against a fresh in-memory Postgres (PGlite, migrations only, no seed): each test builds its
//         own rows. This is where "once only", transactions and "Live only" are proven (R2, R7, R9).
const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        test: { name: "unit", include: ["lib/domain/**/*.test.ts"], environment: "node" },
        resolve: { alias: { "@": root } },
      },
      {
        test: {
          name: "data",
          include: ["lib/data/**/*.test.ts"],
          environment: "node",
          globalSetup: ["./test/db-global-setup.mjs"],
          env: { DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:5435/postgres?sslmode=disable", DB_POOL_MAX: "1" },
          fileParallelism: false,
        },
        resolve: {
          alias: {
            "@": root,
            "server-only": path.join(root, "test/stubs/server-only.ts"),
            "next/server": path.join(root, "test/stubs/next-server.ts"),
          },
        },
      },
    ],
  },
});
