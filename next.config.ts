import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@napi-rs/canvas", "tesseract.js"],
  outputFileTracingIncludes: {
    "/api/extract": [
      "./node_modules/tesseract.js/src/worker-script/**",
      "./node_modules/@tesseract.js-data/eng/**",
      "./node_modules/@tesseract.js-data/ben/**",
    ],
  },
};

export default nextConfig;
