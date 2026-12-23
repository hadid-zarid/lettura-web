'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

const MENU = [['/', 'Beranda'], ['/radar', 'Radar'], ['/lab', 'Lab'], ['/klub', 'Klub'], ['/pemain', 'Pemain'], ['/timnas', 'Timnas'], ['/tentang', 'Tentang'], ['/pengaturan', 'Pengaturan']];

export function Menu() {
  const p = usePathname(), r = useRef<HTMLElement>(null);
  // Di ponsel menu lebih lebar dari layar, jadi halaman yang aktif digeser ke tengah.
  useEffect(() => { const n = r.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft += a.getBoundingClientRect().left - n.getBoundingClientRect().left - (n.clientWidth - a.offsetWidth) / 2; }, [p]);
  return (
    <nav ref={r} aria-label="Halaman">
      {MENU.map(([u, n]) => <Link key={u} href={u} aria-current={(u === '/' ? p === '/' : p.startsWith(u)) ? 'page' : undefined}>{n}</Link>)}
    </nav>
  );
}
