import type { Metadata } from 'next';
import { Band, DaftarBerita } from '@/komponen/ui';
import { tanpaKembar } from '@/lib/baca';
import { ambilBerita, urutPenting } from '@/lib/data';

export const metadata: Metadata = { title: 'Timnas' };
export const dynamic = 'force-dynamic';

export default async function Timnas() {
  const b = urutPenting(await ambilBerita({ timnas: true, hari: 14, n: 300 }));
  const muda = b.filter((x) => /\bU-?\d{2}\b|garuda muda/i.test(x.judul)), putri = b.filter((x) => /putri|pertiwi/i.test(x.judul)), senior = b.filter((x) => !muda.includes(x) && !putri.includes(x));
  return (
    <>
      <section className="band lap mrh"><div className="in"><h1 className="kepala1">Timnas Indonesia</h1><DaftarBerita isi={tanpaKembar(senior, 4)} besar /></div></section>
      <Band><div className="g2 kiri">
        <div><h2>Berita lain</h2><DaftarBerita isi={tanpaKembar(senior, 18).slice(4)} /></div>
        <div><h2>Kelompok umur</h2><DaftarBerita isi={tanpaKembar(muda, 7)} /><h2 style={{ marginTop: 36 }}>Timnas Putri</h2><DaftarBerita isi={tanpaKembar(putri, 5)} /></div>
      </div></Band>
    </>
  );
}
