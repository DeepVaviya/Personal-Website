import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  // dev only: let phones on the local network load the dev bundle
  // (e.g. http://192.168.1.9:3000) — ignored by the static production build
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
