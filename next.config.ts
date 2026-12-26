import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      // Short address for the HirO users' Facebook group. Temporary (307) on purpose, so browsers
      // don't cache it and the target can change without breaking links already shared.
      {
        source: "/community",
        destination: "https://www.facebook.com/groups/hiro.community/",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
