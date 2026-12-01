import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The prototype ships its own optimised photographs; skip the image pipeline
  // so builds never depend on sharp.
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
