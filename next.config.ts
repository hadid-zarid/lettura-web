import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // Halaman yang baru dibuka tidak diminta ulang selama satu menit. Berita baru tetap masuk lewat komponen/segar.tsx.
  experimental: { staleTimes: { dynamic: 60 } },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }];
  },
};

export default config;
