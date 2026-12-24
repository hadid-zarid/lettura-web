import type { Metadata } from 'next';
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from 'next/font/google';
import Link from 'next/link';
import { Suspense } from 'react';
import { Menu } from '@/komponen/nav';
import { Pindah } from '@/komponen/pindah';
import { Segar } from '@/komponen/segar';
import { Logo } from '@/komponen/logo';
import { ALAMAT, bolehIndeks } from '@/lib/seo';
import './globals.css';

const isi = Sofia_Sans({ subsets: ['latin', 'latin-ext'], variable: '--huruf-isi' });
const judul = Sofia_Sans_Extra_Condensed({ subsets: ['latin', 'latin-ext'], variable: '--huruf-judul' });

export const metadata: Metadata = {
  metadataBase: new URL(ALAMAT),
  title: { default: 'Lettura', template: '%s · Lettura' },
  description: 'Berita bola, rumor transfer, dan proyeksi FPL.',
  robots: bolehIndeks() ? undefined : { index: false, follow: false },
};

export default function Tata({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${isi.variable} ${judul.variable}`}>
      <body>
        <header id="nav"><div className="in"><Link className="lg" href="/" aria-label="Lettura, ke Beranda"><Logo /></Link><Menu /></div></header>
        <Segar />
        <Suspense><Pindah /></Suspense>
        <main>{children}</main>
        <footer className="band"><div className="in">
          <p><b>Lettura del Gioco</b> (dibaca let-TU-ra), dari bahasa Italia: membaca permainan.</p>
          <small>Judul dan tautan berita milik media masing-masing. Data fantasy dari API publik Fantasy Premier League. Tidak berafiliasi dengan liga, klub, atau FPL.</small>
        </div></footer>
      </body>
    </html>
  );
}
