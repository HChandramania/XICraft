import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: process.env.XICRAFT_API_PROXY_ORIGIN
    ? { NEXT_PUBLIC_API_BASE_URL: "/api/backend" }
    : {},
  // Optional hosting proxy keeps browser API traffic on the frontend origin.
  async rewrites() {
    const origin = process.env.XICRAFT_API_PROXY_ORIGIN;
    if (!origin) return [];
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.origin !== origin) {
      throw new Error("XICRAFT_API_PROXY_ORIGIN must be an HTTPS origin");
    }
    return [{ source: "/api/backend/:path*", destination: `${origin}/api/v1/:path*` }];
  },
  distDir: process.env.XICRAFT_NEXT_DIST_DIR || ".next",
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
