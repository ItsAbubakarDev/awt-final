import type { NextConfig } from "next";

// Security headers for every response. (No strict CSP: Next.js injects inline scripts for hydration.)
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// Cache Components is OFF on purpose: the exam asks for an explicit rendering strategy per page
// (SSG / ISR with `revalidate` / SSR with `dynamic = "force-dynamic"`). Those route segment
// configs only exist in the classic caching model.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["pino"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
