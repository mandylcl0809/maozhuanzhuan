import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker/DSM 部署時輸出 standalone；Vercel 維持預設（不設 DOCKER_BUILD）
  output: process.env.DOCKER_BUILD === '1' ? 'standalone' : undefined,
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: false,
  partialPrefetching: false,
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
