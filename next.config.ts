import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fundação: leituras de sessão/DB dinâmicas; Cache Components entra em fases seguintes.
  cacheComponents: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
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
