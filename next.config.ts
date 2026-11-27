import type { NextConfig } from "next";

// Production is served under app.afhs.my.id/vgc/ (same origin as the shortlink
// API, so its session works). The Docker build sets NEXT_BASE_PATH=/vgc; local
// dev keeps the root path. Inlined at build time.
const basePath = process.env.NEXT_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
