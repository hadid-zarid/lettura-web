import type { Metadata } from 'next';
import Link from 'next/link';
import { Band, DaftarBerita, Warna } from '@/komponen/ui';
import { tanpaKembar } from '@/lib/baca';
import { ambilBerita, ambilFplTersimpan, urutPenting } from '@/lib/data';
import { klasemen } from '@/lib/fpl';
import { KLUB, klubDariFpl, LIGA } from '@/lib/klub';

export const metadata: Metadata = { title: 'Klub' };
export const dynamic = 'force-dynamic';

const Kisi = ({ l }: { l: string }) => (
  <div className="klb">{Object.entries(KLUB).filter(([, v]) => v.liga === l).sort((a, b) => a[1].nama.localeCompare(b[1].nama)).map(([k, v]) => <Link key={k} href={`/klub/${k}`}><Warna k={k} />{v.nama}</Link>)}</div>
);

export default async function DaftarKlub({ searchParams }: { searchParams: Promise<{ liga?: string }> }) {
  const { liga } = await searchParams, l = liga && LIGA[liga] ? liga : '';
  const menu = <nav className="ctl" aria-label="Pilih liga">{[['', 'Semua'], ...Object.entries(LIGA)].map(([k, n]) => <Link key={k} href={k ? `/klub?liga=${k}` : '/klub'} aria-current={k === l ? 'true' : undefined}>{n}</Link>)}</nav>;
  if (!l) return <><Band><h1>Klub</h1>{menu}</Band>{Object.entries(LIGA).map(([k, n]) => <Band key={k}><h2>{n}</h2><Kisi l={k} /></Band>)}</>;
  const [b, fpl] = await Promise.all([ambilBerita({ liga: [l], n: 150 }), l === 'eng' ? ambilFplTersimpan() : null]);
  return (
    <>
      <Band><h1>{LIGA[l]}</h1>{menu}<Kisi l={l} /></Band>
      <Band><div className={fpl ? 'g2' : ''}>
        <div><h2>Berita</h2><DaftarBerita isi={tanpaKembar(urutPenting(b), 15)} /></div>
        {fpl && <div><h2>Klasemen</h2><table className="klas"><thead><tr><th>#</th><th>Klub</th><th className="n">Main</th><th className="n">Selisih</th><th className="n">Poin</th></tr></thead>
          <tbody>{klasemen(fpl.isi).map((r, i) => <tr key={r.t}><td>{i + 1}</td><td><Link href={`/klub/${klubDariFpl(r.t) ?? ''}`}>{fpl.isi.tim[r.t]}</Link></td><td className="n">{r.main}</td><td className="n">{r.gm - r.gk > 0 ? '+' : ''}{r.gm - r.gk}</td><td className="n"><b>{r.poin}</b></td></tr>)}</tbody></table>
          <small>Dihitung dari hasil laga di FPL. Pengurangan poin tidak ikut dihitung.</small></div>}
      </div></Band>
    </>
  );
}
