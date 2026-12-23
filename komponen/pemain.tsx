import Link from 'next/link';
import { KLUB, namaKlub } from '@/lib/klub';
import { POSISI, type PemainLiga } from '@/lib/pemain';
import { Gambar } from './gambar';
import { Lambang } from './ui';

const gelap = (h: string) => { const n = parseInt(h.slice(1), 16); return (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 150; };
/** Pemain tanpa foto tampil sebagai jersey klubnya dengan nomor punggung. */
const KaosNomor = ({ p }: { p: PemainLiga }) => {
  const w1 = KLUB[p.k]?.w1 ?? '#8a8f98', w2 = KLUB[p.k]?.w2 ?? '#ffffff';
  return <svg className="pm-kaos" viewBox="-4 -4 108 104" aria-hidden="true"><path d="M33 4 4 19l10 25 12-5v53h48V39l12 5 10-25L67 4c-3 9-31 9-34 0Z" fill={w1} stroke={w2} strokeWidth="5" strokeLinejoin="round" /><text x="50" y="69" textAnchor="middle" fill={gelap(w1) ? '#fff' : '#17100f'}>{p.no}</text></svg>;
};
export const FotoPemain = ({ p }: { p: PemainLiga }) => <span className="pm-f"><Gambar src={p.foto} w={110} h={140} ganti={<KaosNomor p={p} />} /></span>;

/** Tanpa prefetch: satu halaman daftar berisi puluhan pemain, dan tiap detail meminta data ke luar. */
export const tautPemain = (p: PemainLiga) => `/pemain/${encodeURIComponent(p.id)}`;
const Hitung = ({ n, nama }: { n: number | null; nama: string }) => (n == null ? null : <span><b>{n}</b> {nama}</span>);

export function DaftarPemain({ isi, tanpaKlub }: { isi: PemainLiga[]; tanpaKlub?: boolean }) {
  return (
    <ul className="pm">
      {isi.map((p) => (
        <li key={p.id}>
          <FotoPemain p={p} />
          <div>
            <strong><Link href={tautPemain(p)} prefetch={false}>{p.n}</Link></strong>
            {!tanpaKlub && <Link href={`/klub/${p.k}`}><Lambang k={p.k} w={20} />{namaKlub(p.k)}</Link>}
            <small>{[p.no && `No. ${p.no}`, p.pos && POSISI[p.pos], p.umur && `${p.umur} tahun`, p.neg].filter(Boolean).join(', ')}</small>
            <div className="pm-a"><Hitung n={p.gol} nama="gol" /><Hitung n={p.as} nama="assist" /><Hitung n={p.main} nama="main" /></div>
          </div>
        </li>
      ))}
    </ul>
  );
}
