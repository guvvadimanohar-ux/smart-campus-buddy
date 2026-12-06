import type { NextConfig } from 'next';
const config: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '4mb'
    }
  },
  turbopack: {
    root: process.cwd()
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [{
        key: 'X-Content-Type-Options',
        value: 'nosniff'
      }, {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin'
      }, {
        key: 'X-Frame-Options',
        value: 'DENY'
      }, {
        key: 'Content-Security-Policy',
        value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"
      }, {
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000'
      }]
    }];
  }
};
export default config;
