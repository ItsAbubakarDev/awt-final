import type { NextConfig } from "next";

// Cache Components is OFF on purpose: the exam asks for an explicit rendering strategy per page
// (SSG / ISR with `revalidate` / SSR with `dynamic = "force-dynamic"`). Those route segment
// configs only exist in the classic caching model.
const nextConfig: NextConfig = {
  serverExternalPackages: ["pino"],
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
