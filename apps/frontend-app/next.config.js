/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@alpha-risk/types', '@alpha-risk/validation'],

  // Enable standalone output for containerized deployments
  output: process.env.VERCEL ? undefined : 'standalone',

  // Environment variables available to the browser
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },

  // Rewrites for local development (proxy to backend)
  // In production, frontend calls backend directly via NEXT_PUBLIC_API_URL
  async rewrites() {
    // Skip rewrites if using direct API URL in production
    if (process.env.NEXT_PUBLIC_API_URL) {
      return [];
    }

    return [
      {
        source: '/api/:path*',
        destination: process.env.API_URL ?? 'http://localhost:4000/api/:path*',
      },
    ];
  },

  // Headers for security
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
