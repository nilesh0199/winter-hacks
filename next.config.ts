import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      {
        source: "/how-it-works",
        destination: "/how",
        permanent: true,
      },
      {
        source: "/how-it-works/:path*",
        destination: "/how/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
