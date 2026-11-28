import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@flop/shared"],
  reactStrictMode: true,
};

export default nextConfig;
