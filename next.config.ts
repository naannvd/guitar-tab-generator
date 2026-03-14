import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['@tensorflow/tfjs', '@spotify/basic-pitch'],
};

export default nextConfig;
