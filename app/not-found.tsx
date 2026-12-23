import Link from 'next/link';
import { Band } from '@/komponen/ui';
export default function TidakAda() { return <Band><h1>Halaman tidak ditemukan</h1><p><Link href="/klub">Lihat semua klub</Link></p></Band>; }
