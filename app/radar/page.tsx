import type { Metadata } from 'next';
import Link from 'next/link';
import { Band, DaftarBerita } from '@/komponen/ui';
import { TAHAP, tanpaKembar } from '@/lib/baca';
import { ambilBerita } from '@/lib/data';
import { KLUB_UTAMA, LIGA } from '@/lib/klub';

export const metadata: Metadata = { title: 'Radar' };
export const dynamic = 'force-dynamic';

const KET = ['', 'Baru dihubungkan dengan sebuah klub.', 'Klub dilaporkan tertarik atau memantau.', 'Pembicaraan sudah dilaporkan.', 'Ada tawaran yang diajukan.', 'Kesepakatan sudah diberitakan.', 'Tinggal tes medis.', 'Diumumkan atau diberitakan selesai.'];

export default async function Radar({ searchParams }: { searchParams: Promise<{ liga?: string }> }) {
  const { liga } = await searchParams, l = liga && (LIGA[liga] || liga === KLUB_UTAMA) ? liga : '';
  const b = await ambilBerita({ transfer: true, hari: 10, n: 500, ...(l === KLUB_UTAMA ? { klub: l } : l ? { liga: [l] } : {}) });
  const pilihan = [['', 'Semua'], [KLUB_UTAMA, 'Real Madrid'], ...Object.entries(LIGA)];
  const tahap = [7, 6, 5, 4, 3, 2, 1].map((t) => ({ t, isi: tanpaKembar(b.filter((x) => x.tahap === t), 12) })).filter((x) => x.isi.length);
  return (
    <>
      <Band>
        <h1>Radar transfer</h1>
        <p style={{ marginTop: 16 }}>Berita transfer sepuluh hari terakhir, diurutkan dari tahap yang paling dekat dengan resmi. Tahap dibaca dari kata di judul, jadi cek artikelnya sebelum percaya.</p>
        <nav className="ctl" aria-label="Saring liga">{pilihan.map(([k, n]) => <Link key={k} href={k ? `/radar?liga=${k}` : '/radar'} aria-current={k === l ? 'true' : undefined}>{n}</Link>)}</nav>
        {!tahap.length && <p className="mut">Belum ada berita transfer untuk pilihan ini.</p>}
      </Band>
      {tahap.map(({ t, isi }) => <Band key={t} lap={t >= 5}><h2>{TAHAP[t]}</h2><p className="mut">{KET[t]}</p><DaftarBerita isi={isi} /></Band>)}
    </>
  );
}
