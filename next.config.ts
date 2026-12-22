import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Ya usamos CLAUDE.md para instrucciones de agentes; no generar AGENTS.md.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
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
