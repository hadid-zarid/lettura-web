import type { Metadata } from 'next';
import { seo } from '@/lib/seo';
import Link from 'next/link';
import { Band, BarisLaga, BeritaUtama, DaftarBerita, Klasemen, Lambang, pisahUtama } from '@/komponen/ui';
import { tanpaKembar } from '@/lib/baca';
import { ambilBerita, ambilLagaTersimpan, urutPenting } from '@/lib/data';
import { KLUB, LIGA } from '@/lib/klub';
import { berikut } from '@/lib/laga';
import { pendek } from '@/lib/waktu';

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ liga?: string }> }): Promise<Metadata> {
  const { liga } = await searchParams;
  if (!liga || !Object.hasOwn(LIGA, liga)) return seo({ judul: 'Klub liga top Eropa dan Indonesia', uraian: 'Pilih klub dari lima liga top Eropa, BRI Super League, dan Liga 2 untuk membaca berita, jadwal, dan rumor transfernya.', jalur: '/klub' });
  const apa = liga.startsWith('idn') ? 'berita dan jadwal' : 'klasemen, jadwal, dan berita';
  return seo({ judul: `${LIGA[liga]}: ${apa}`, uraian: `${apa[0].toUpperCase()}${apa.slice(1)} ${LIGA[liga]} musim ini, lengkap dengan halaman tiap klub.`, jalur: `/klub?liga=${liga}` });
}
export const dynamic = 'force-dynamic';

const Kisi = ({ l }: { l: string }) => (
  <div className="kisi">{Object.entries(KLUB).filter(([, v]) => v.liga === l).sort((a, b) => a[1].nama.localeCompare(b[1].nama)).map(([k, v]) => <Link key={k} href={`/klub/${k}`}><Lambang k={k} w={58} />{v.nama}</Link>)}</div>
);

export default async function DaftarKlub({ searchParams }: { searchParams: Promise<{ liga?: string }> }) {
  const { liga } = await searchParams, l = liga && Object.hasOwn(LIGA, liga) ? liga : '';
  const menu = <nav className="ctl" aria-label="Pilih liga" style={{ marginTop: 20 }}>{[['', 'Semua'], ...Object.entries(LIGA)].map(([k, n]) => <Link key={k} href={k ? `/klub?liga=${k}` : '/klub'} aria-current={k === l ? 'true' : undefined}>{n}</Link>)}</nav>;
  if (!l) return <><Band><h1>Pilih klub</h1>{menu}</Band>{Object.entries(LIGA).map(([k, n]) => <Band key={k}><h2><Link href={`/klub?liga=${k}`}>{n}</Link></h2><Kisi l={k} /></Band>)}</>;
  const [b, laga] = await Promise.all([ambilBerita({ liga: [l], n: 200 }), ambilLagaTersimpan()]);
  const [u, s] = pisahUtama(tanpaKembar(urutPenting(b), 10)), klas = laga.klasemen[l], nanti = berikut(laga.laga.filter((x) => x.liga === l)).slice(0, 8);
  return (
    <>
      <Band><h1>{LIGA[l]}</h1>{menu}</Band>
      <Band><div className="g2 kiri">
        <div><BeritaUtama b={u} utama /><div className="jarak"><DaftarBerita isi={s} kosong="" /></div></div>
        {klas ? <div><h2>Klasemen</h2><Klasemen isi={klas} />{nanti.length > 0 && <div className="jarak"><h2>Laga berikutnya</h2><ul>{nanti.map((x) => <BarisLaga key={x.id} l={x} kapan={`${pendek(x.d)} WIB`} />)}</ul></div>}</div>
          : <div><h2>Klasemen</h2><p className="mut">Belum tersedia. Sumber gratis yang ada masih memuat klasemen musim lalu.</p></div>}
      </div></Band>
      <Band><h2>Semua klub</h2><Kisi l={l} /></Band>
    </>
  );
}
