import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@gestao3d/core", "@gestao3d/db"],
};

export default nextConfig;
