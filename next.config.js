/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Better for hackathon deploy: no ESLint blocking the build
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Security headers — CSP tuned for WebCrypto, WebNFC, camera, inline styles
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // Next.js needs 'unsafe-inline' for styles; scripts need eval in dev only
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self' data:",
              // WebNFC + camera + QR decoding
              "connect-src 'self'",
              "media-src 'self' blob:",
              "worker-src 'self' blob:",
            ].join("; "),
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "no-referrer",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), nfc=(self), microphone=()",
          },
        ],
      },
      // Long cache for service worker & static assets
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;