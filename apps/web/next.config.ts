import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  webpack(config) {
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      ".js": [".ts", ".tsx", ".js"],
      ".jsx": [".tsx", ".jsx"],
    };
    return config;
  },
  transpilePackages: [
    "@summonstats/api-client",
    "@summonstats/analysis",
    "@summonstats/ai",
    "@summonstats/contracts",
    "@summonstats/database",
    "@summonstats/otp-ranking",
    "@summonstats/static-data",
    "@summonstats/ui",
  ],
};

export default nextConfig;
