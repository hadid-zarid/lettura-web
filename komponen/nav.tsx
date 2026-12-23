'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const MENU = [['/', 'Beranda'], ['/radar', 'Radar'], ['/lab', 'Lab'], ['/klub', 'Klub'], ['/timnas', 'Timnas'], ['/tentang', 'Tentang'], ['/pengaturan', 'Pengaturan']];

export function Menu() {
  const p = usePathname();
  return (
    <nav aria-label="Halaman">
      {MENU.map(([u, n]) => <Link key={u} href={u} aria-current={(u === '/' ? p === '/' : p.startsWith(u)) ? 'page' : undefined}>{n}</Link>)}
    </nav>
  );
}
