import type { Metadata } from 'next';
import { seo } from '@/lib/seo';
import { Band, BarisLaga, BeritaUtama, DaftarBerita, Duel, namaSisi, pisahUtama, Poster } from '@/komponen/ui';
import { tanpaKembar } from '@/lib/baca';
import { ambilBerita, ambilLagaTersimpan, urutPenting } from '@/lib/data';
import { berikut } from '@/lib/laga';
import { jam, lengkap, pendek, sisa } from '@/lib/waktu';

export const metadata: Metadata = seo({ judul: 'Timnas Indonesia: jadwal dan berita', uraian: 'Jadwal laga, hasil, dan berita terbaru Timnas Indonesia dari berbagai media.', jalur: '/timnas' });
export const dynamic = 'force-dynamic';
const GBK = 'https://upload.wikimedia.org/wikipedia/en/thumb/7/7a/Asian_Games_2018_GBK_Stadium_10.jpg/960px-Asian_Games_2018_GBK_Stadium_10.jpg';

export default async function Timnas() {
  const [semua, laga] = await Promise.all([ambilBerita({ timnas: true, hari: 14, n: 300 }), ambilLagaTersimpan()]), b = urutPenting(semua);
  const muda = b.filter((x) => /\bU-?\d{2}\b|garuda muda/i.test(x.judul)), putri = b.filter((x) => /putri|pertiwi/i.test(x.judul)), senior = b.filter((x) => !muda.includes(x) && !putri.includes(x));
  const n = berikut(laga.timnas)[0], usai = laga.timnas.filter((x) => x.status === 'usai').slice(-5).reverse(), [u, s] = pisahUtama(tanpaKembar(senior, 13));
  return (
    <>
      <Poster foto={GBK} merah>
        {n ? <><p className="kpt"><b>{n.lomba}</b> {lengkap(n.d)}{n.tempat && `, ${n.tempat}`}</p><h1>{namaSisi(n.h)} vs {namaSisi(n.a)}, {sisa(n.d)}</h1><Duel l={n} tengah={jam(n.d)} /></>
          : <><h1>Timnas Indonesia</h1><p style={{ margin: '18px 0 clamp(30px,6vw,90px)', fontSize: 18 }}>Belum ada laga dalam dua bulan ke depan. Piala Asia yang semula Januari 2027 diundur ke akhir 2027.</p></>}
      </Poster>
      <Band><div className="g2 kiri">
        <div><BeritaUtama b={u} /><div className="jarak"><DaftarBerita isi={s} kosong={u ? '' : undefined} /></div></div>
        <div>{usai.length > 0 && <><h2>Hasil terakhir</h2><ul>{usai.map((x) => <BarisLaga key={x.id} l={x} kapan={pendek(x.d)} />)}</ul></>}
          <div className={usai.length ? 'jarak' : ''}><h2>Kelompok umur</h2><DaftarBerita isi={tanpaKembar(muda, 6)} /></div><div className="jarak"><h2>Timnas Putri</h2><DaftarBerita isi={tanpaKembar(putri, 4)} /></div></div>
      </div></Band>
    </>
  );
}
