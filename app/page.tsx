import Link from 'next/link';
import { Band, DaftarBerita, Garis } from '@/komponen/ui';
import { tanpaKembar } from '@/lib/baca';
import { ambilBerita, ambilFplTersimpan, ambilPengaturan, urutPenting } from '@/lib/data';
import { KLUB, KLUB_UTAMA, LIGA, namaKlub } from '@/lib/klub';
import { lengkap, sisa } from '@/lib/waktu';

export const dynamic = 'force-dynamic';
const EROPA = ['eng', 'esp', 'ita', 'ger', 'fra'];

export default async function Beranda() {
  const [utama, eropa, indonesia, timnas, fpl, atur] = await Promise.all([
    ambilBerita({ klub: KLUB_UTAMA, n: 80 }), ambilBerita({ liga: EROPA, n: 600, hari: 3 }), ambilBerita({ liga: ['idn', 'idn2'], n: 120 }),
    ambilBerita({ timnas: true, n: 40 }), ambilFplTersimpan(), ambilPengaturan(),
  ]);
  const pantau = await Promise.all(atur.klub_pantau.filter((k) => KLUB[k]).map(async (k) => ({ k, b: await ambilBerita({ klub: k, n: 30 }) })));
  const rm = tanpaKembar(urutPenting(utama), 9);
  return (
    <>
      <section className="band lap poster"><Garis /><div className="in" style={{ position: 'relative' }}>
        <h1 className="kepala1"><Link href={`/klub/${KLUB_UTAMA}`} style={{ textDecoration: 'none' }}>Real Madrid</Link></h1>
        <div className="g2 kiri"><DaftarBerita isi={rm.slice(0, 4)} besar tanpa={KLUB_UTAMA} /><DaftarBerita isi={rm.slice(4)} tanpa={KLUB_UTAMA} kosong=" " /></div>
      </div></section>
      {fpl?.isi.gw && fpl.isi.deadline && (
        <Band><h2>Deadline GW{fpl.isi.gw} {sisa(fpl.isi.deadline)}</h2><p>{lengkap(fpl.isi.deadline)}. <Link href="/lab"><b>Buka Lab</b></Link></p></Band>
      )}
      {pantau.map(({ k, b }) => (
        <Band key={k}><h2><Link href={`/klub/${k}`} style={{ textDecoration: 'none' }}>{namaKlub(k)}</Link></h2><DaftarBerita isi={tanpaKembar(urutPenting(b), 4)} tanpa={k} /></Band>
      ))}
      <Band>
        <h2>Lima liga top Eropa</h2>
        <div className="g3">
          {EROPA.map((l) => <div key={l}><h3><Link href={`/klub?liga=${l}`}>{LIGA[l]}</Link></h3><DaftarBerita isi={tanpaKembar(urutPenting(eropa.filter((b) => b.liga.includes(l) && !b.klub.includes(KLUB_UTAMA))), 5)} /></div>)}
        </div>
      </Band>
      <Band>
        <h2>Sepak bola Indonesia</h2>
        <div className="g3">
          <div><h3><Link href="/timnas">Timnas</Link></h3><DaftarBerita isi={tanpaKembar(urutPenting(timnas), 5)} /></div>
          {['idn', 'idn2'].map((l) => <div key={l}><h3><Link href={`/klub?liga=${l}`}>{LIGA[l]}</Link></h3><DaftarBerita isi={tanpaKembar(urutPenting(indonesia.filter((b) => b.liga.includes(l) && !b.timnas)), 5)} /></div>)}
        </div>
      </Band>
    </>
  );
}
