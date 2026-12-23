import type { Metadata } from 'next';
import Link from 'next/link';
import { Band, BeritaUtama, Lambang } from '@/komponen/ui';
import { TAHAP, tanpaKembar } from '@/lib/baca';
import { ambilBerita } from '@/lib/data';
import { KLUB_UTAMA, LIGA } from '@/lib/klub';

export const metadata: Metadata = { title: 'Radar' };
export const dynamic = 'force-dynamic';

const KET = ['', 'Baru dihubungkan dengan sebuah klub.', 'Klub dilaporkan tertarik atau memantau.', 'Pembicaraan sudah dilaporkan.', 'Ada tawaran yang diajukan.', 'Kesepakatan sudah diberitakan.', 'Tinggal tes medis.', 'Diumumkan atau diberitakan selesai.'];

export default async function Radar({ searchParams }: { searchParams: Promise<{ liga?: string }> }) {
  const { liga } = await searchParams, l = liga && (Object.hasOwn(LIGA, liga) || liga === KLUB_UTAMA) ? liga : '';
  const b = await ambilBerita({ transfer: true, hari: 10, n: 500, ...(l === KLUB_UTAMA ? { klub: l } : l ? { liga: [l] } : {}) });
  const pilihan = [['', 'Semua'], [KLUB_UTAMA, 'Real Madrid'], ...Object.entries(LIGA)];
  const isi = TAHAP.map((_, t) => (t ? tanpaKembar(b.filter((x) => x.tahap === t), 500) : []));
  return (
    <>
      <Band>
        <h1>Seberapa dekat dengan resmi?</h1>
        <p style={{ marginTop: 16 }}>Berita transfer sepuluh hari terakhir, dari yang baru dikaitkan sampai yang resmi. Tahapnya dibaca dari kata di judul, jadi cek artikelnya sebelum percaya.</p>
        <nav className="ctl" aria-label="Saring liga">{pilihan.map(([k, n]) => <Link key={k} href={k ? `/radar?liga=${k}` : '/radar'} aria-current={k === l ? 'true' : undefined}>{n}</Link>)}</nav>
        {b.length ? <div className="tga">{[1, 2, 3, 4, 5, 6, 7].map((t) => { const x = <><b>{isi[t].length}</b><span>{TAHAP[t]}</span><i style={{ height: 14 + t * 13 }} /></>; return isi[t].length ? <a key={t} href={`#tahap-${t}`} className={t >= 5 ? 'pns' : undefined}>{x}</a> : <span key={t}>{x}</span>; })}</div> : <p className="mut">Belum ada berita transfer untuk pilihan ini.</p>}
      </Band>
      {[7, 6, 5, 4, 3, 2, 1].filter((t) => isi[t].length).map((t) => (
        <Band key={t} lap={t >= 5} id={`tahap-${t}`}><h2>{TAHAP[t]}</h2><p className="mut" style={{ marginBottom: 20 }}>{KET[t]}{isi[t].length > 12 && ` Yang tampil 12 terbaru dari ${isi[t].length}.`}</p>
          <div className="rdr">{isi[t].slice(0, 12).map((x) => <div key={x.tautan}>{x.klub.length > 0 && <div className="lgs">{x.klub.slice(0, 4).map((k) => <Lambang key={k} k={k} w={34} />)}</div>}<BeritaUtama b={x} sedang /></div>)}</div>
        </Band>
      ))}
    </>
  );
}
