const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // iyzipay paketini external olarak işaretle - filesystem erişimi için gerekli
  serverExternalPackages: ['iyzipay'],
  async redirects() {
    return [
      {
        source: '/995-kampanyasi',
        destination: '/urunlerimiz',
        permanent: true,
      },
      {
        source: '/manav',
        destination: '/ayse-teyzenin-pazari',
        statusCode: 301,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/tesekkurler',
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        source: '/api/orders/thank-you-session',
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'no-referrer',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;

