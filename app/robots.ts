import type { MetadataRoute } from 'next';
import { ALAMAT, bolehIndeks } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export default function robots(): MetadataRoute.Robots {
  if (!bolehIndeks()) return { rules: { userAgent: '*', disallow: '/' } };
  // Lab untuk tim tertentu dihitung ulang tiap kali, dan hasil pencarian pemain tidak ada habisnya.
  return { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/lab?tim=', '/pemain?*q='] }, sitemap: `${ALAMAT}/sitemap.xml` };
}
