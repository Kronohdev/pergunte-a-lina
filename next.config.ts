import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  outputFileTracingIncludes: {
    "/fonte/*": ["./corpus/**/*"],
    "/": ["./eval/resultados/*.json"],
    "/avaliacao": ["./eval/resultados/*.json"],
  },
};

export default nextConfig;
