import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The cloud preview serves this dev server behind a proxied hostname.
  // Add your own preview hostname here if you deploy the demo somewhere else.
  allowedDevOrigins: [
    "yyh9fu88ic-3000.agent37.app",
    "localhost",
    "127.0.0.1",
  ],
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
