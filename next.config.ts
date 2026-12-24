import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // Mesin pencari dan aplikasi obrolan menerima judul dan deskripsi langsung di <head>, tidak menyusul.
  htmlLimitedBots: /bot|crawl|spider|google|bing|yandex|duckduck|facebookexternalhit|whatsapp|telegram|slack|discord|embed|preview|inspection|validator/i,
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
