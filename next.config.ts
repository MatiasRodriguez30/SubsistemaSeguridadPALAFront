import type { NextConfig } from "next";

const backendApiUrl = (process.env.BACKEND_API_URL ?? "https://subsistemaseguridadpala.onrender.com").replace(/\/$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendApiUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
