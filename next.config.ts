import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Ship the seeded SQLite database inside every serverless bundle so the
  // /tmp bootstrap in src/lib/db.ts can seed Vercel on cold start.
  outputFileTracingIncludes: {
    "/**": ["./db/custom.db"],
  },
};

export default nextConfig;
