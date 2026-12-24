import type { Metadata } from 'next';
import { KLUB, LIGA, namaKlub } from './klub.ts';
import type { PemainLiga } from './pemain.ts';

/** Alamat resmi untuk Google. Kalau nanti memakai domain sendiri, isi ALAMAT_SITUS di Vercel. */
const asal = process.env.ALAMAT_SITUS || process.env.VERCEL_PROJECT_PRODUCTION_URL || 'lettura-web.vercel.app';
export const ALAMAT = (/^https?:\/\//.test(asal) ? asal : `https://${asal}`).replace(/\/+$/, '');
/** Situs yang dikunci dan salinan uji coba di Vercel tidak boleh masuk Google. */
export const bolehIndeks = () => process.env.SITUS_TERKUNCI !== '1' && process.env.VERCEL_ENV !== 'preview';

type Isi = { judul: string; uraian: string; jalur: string; /** false: halaman hasil saringan atau yang isinya terlalu sedikit. */ indeks?: boolean };
export function seo({ judul, uraian, jalur, indeks = true }: Isi): Metadata {
  return {
    title: judul, description: uraian, ...(indeks && { alternates: { canonical: jalur } }),
    openGraph: { title: judul, description: uraian, url: jalur, siteName: 'Lettura', locale: 'id_ID', type: 'website', images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Lettura' }] },
    twitter: { card: 'summary_large_image', title: judul, description: uraian, images: ['/opengraph-image'] },
    robots: bolehIndeks() ? { index: indeks, follow: true, googleBot: { index: indeks, follow: true, 'max-image-preview': 'large' } } : { index: false, follow: false },
  };
}

/** Pemain yang jarang bermain halamannya hampir kosong, jadi tidak ditawarkan ke Google. */
export const layakIndeks = (p: PemainLiga) => p.main >= 5;
export const jalurPemain = (p: Pick<PemainLiga, 'id'>) => `/pemain/${encodeURIComponent(p.id)}`;

export function petaSitus(pemain: PemainLiga[]): string[] {
  return ['/', '/radar', '/lab', '/klub', '/pemain', '/timnas', '/tentang', ...Object.keys(LIGA).flatMap((l) => [`/klub?liga=${l}`, `/pemain?liga=${l}`]), ...Object.keys(KLUB).map((k) => `/klub/${k}`), ...new Set(pemain.filter(layakIndeks).map(jalurPemain))].map((j) => ALAMAT + (j === '/' ? '' : j));
}

/* ---------- Data terstruktur (schema.org) ---------- */
const remah = (a: [string, string][]) => ({ '@type': 'BreadcrumbList', itemListElement: a.map(([name, j], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ALAMAT + j })) });
const graf = (...isi: object[]) => ({ '@context': 'https://schema.org', '@graph': isi });
export const dataSitus = () => graf({ '@type': 'WebSite', name: 'Lettura', alternateName: 'Lettura del Gioco', url: ALAMAT, inLanguage: 'id' });
export function dataKlub(k: string) {
  const v = KLUB[k], url = `${ALAMAT}/klub/${k}`;
  return graf({ '@type': 'SportsTeam', name: v.nama, sport: 'Sepak bola', url, logo: `${ALAMAT}/logo/${k}.webp`, memberOf: { '@type': 'SportsOrganization', name: LIGA[v.liga] }, ...(v.stadion && { location: { '@type': 'Place', name: v.stadion } }), ...(v.berdiri && { foundingDate: String(v.berdiri) }) },
    remah([['Klub', '/klub'], [LIGA[v.liga], `/klub?liga=${v.liga}`], [v.nama, `/klub/${k}`]]));
}
export function dataPemain(p: PemainLiga) {
  return graf({ '@type': 'Person', name: p.n, jobTitle: 'Pemain sepak bola', url: ALAMAT + jalurPemain(p), ...(p.foto?.startsWith('https://') && { image: p.foto }), ...(p.neg && { nationality: p.neg }), affiliation: { '@type': 'SportsTeam', name: namaKlub(p.k), url: `${ALAMAT}/klub/${p.k}` } },
    remah([['Pemain', '/pemain'], [namaKlub(p.k), `/klub/${p.k}`], [p.n, jalurPemain(p)]]));
}
/** Aman ditaruh di dalam <script>: tanda < tidak bisa menutup tag-nya. */
export const teksJson = (x: object) => JSON.stringify(x).replace(/</g, '\\u003c');
