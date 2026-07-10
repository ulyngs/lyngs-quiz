import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export so the app can be bundled into Tauri (and any static host)
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
