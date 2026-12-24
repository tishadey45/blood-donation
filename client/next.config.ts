import type { NextConfig } from "next";

const configuredApiUpstreamUrl = process.env.API_UPSTREAM_URL?.trim();

if (process.env.NODE_ENV === "production" && !configuredApiUpstreamUrl) {
  throw new Error(
    "API_UPSTREAM_URL is required for production builds. Set it to the public Express backend origin (for example https://api.example.com) in the build environment. Do not expose it with a NEXT_PUBLIC_ prefix.",
  );
}

const apiUpstreamUrl = (
  configuredApiUpstreamUrl || "http://localhost:5000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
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
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiUpstreamUrl}/api/v1/:path*`,
      },
      {
        source: "/api/auth/:path*",
        destination: `${apiUpstreamUrl}/api/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;
