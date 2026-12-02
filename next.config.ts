import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The browser tests' server sets NEXT_DIST_DIR so it builds in its own folder. Next 16 allows one `next dev`
  // per build folder, so this lets `npm run test:e2e` run while `npm run dev:local` is up.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
