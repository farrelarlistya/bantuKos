import path from "node:path";
import type { NextConfig } from "next";

const useStandalone =
  process.platform !== "win32" || process.env.NEXT_STANDALONE === "true";

const nextConfig: NextConfig = {
  transpilePackages: ["@bantukos/shared"],
  ...(useStandalone
    ? {
        output: "standalone",
        outputFileTracingRoot: path.join(__dirname, "../../"),
      }
    : {}),
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
