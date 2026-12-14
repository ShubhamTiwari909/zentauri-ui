import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/admin/feedback",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; script-src 'self' 'unsafe-inline'; connect-src 'self'",
          },
        ],
      },
      {
        source: "/api/auth/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/preview/hooks/:slug([a-z0-9-]+).md",
          destination: "/preview/hooks/markdown/:slug",
        },
      ],
    };
  },
  async redirects() {
    return [
      {
        source: "/preview",
        destination: "/preview/components",
        permanent: true,
      },
      {
        source: "/preview/components/installation",
        destination: "/preview/installation",
        permanent: true,
      },
      {
        source: "/preview/hooks/hooks",
        destination: "/preview/hooks",
        permanent: true,
      },
      {
        source: "/toolbar",
        destination: "/preview/components/toolbar",
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.shields.io",
      },
    ],
  },
  transpilePackages: [
    "@zentauri-ui/shared",
    "@zentauri-ui/zentauri-components",
  ],
};

export default nextConfig;
