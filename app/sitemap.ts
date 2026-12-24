import type { MetadataRoute } from 'next';
import { ambilPemainLiga } from '@/lib/data';
import { LIGA } from '@/lib/klub';
import { bolehIndeks, petaSitus } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!bolehIndeks()) return [];
  // Kalau basis data sedang gagal, halaman utama dan klub tetap terdaftar.
  const pemain = await ambilPemainLiga(Object.keys(LIGA)).catch((e) => { console.error('sitemap', e); return []; });
  return petaSitus(pemain).map((url) => ({ url }));
}
