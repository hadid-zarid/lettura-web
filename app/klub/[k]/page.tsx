import type { Metadata } from 'next';
import { DataSeo } from '@/komponen/data-seo';
import { dataKlub, seo } from '@/lib/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Gambar } from '@/komponen/gambar';
import { Band, BarisLaga, BeritaUtama, DaftarBerita, Klasemen, Lambang, namaSisi, pisahUtama, Poster } from '@/komponen/ui';
import { DaftarPemain } from '@/komponen/pemain';
import { tanpaKembar } from '@/lib/baca';
import { ambilBerita, ambilFplTersimpan, ambilLagaTersimpan, ambilPemainLiga, urutPenting } from '@/lib/data';
import { fotoPemain } from '@/lib/fpl';
import { KLUB, LIGA } from '@/lib/klub';
import { berikut, lagaKlub } from '@/lib/laga';
import { saringPemain } from '@/lib/pemain';
import { des, pendek } from '@/lib/waktu';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ k: string }> };
const ada = (k: string) => Object.hasOwn(KLUB, k);

export async function generateMetadata({ params }: P): Promise<Metadata> { const { k } = await params; if (!ada(k)) return { title: 'Klub' }; const n = KLUB[k].nama; return seo({ judul: `${n}: berita, jadwal, dan rumor transfer`, uraian: `Berita terbaru ${n}, jadwal dan hasil laga, posisi di klasemen ${LIGA[KLUB[k].liga]}, kabar cedera, rumor transfer, dan daftar pemain.`, jalur: `/klub/${k}` }); }

export default async function HalamanKlub({ params }: P) {
  const { k } = await params;
  if (!ada(k)) notFound();
  const v = KLUB[k], [b, fpl, data, liga] = await Promise.all([ambilBerita({ klub: k, n: 200, hari: 14 }), v.fpl ? ambilFplTersimpan() : null, ambilLagaTersimpan(), ambilPemainLiga([v.liga])]), skuad = saringPemain(liga, { klub: k, urut: liga.some((p) => p.l.startsWith('idn')) ? 'main' : 'gol' });
  const klas = data.klasemen[v.liga] ?? [], pos = klas.findIndex((r) => r.k === k), laga = lagaKlub(data, k), nanti = berikut(laga).slice(0, 5), usai = laga.filter((x) => x.status === 'usai').slice(-5).reverse();
  const [u, s] = pisahUtama(tanpaKembar(urutPenting(b), 11)), n = nanti[0];
  const transfer = tanpaKembar(b.filter((x) => x.tahap > 0).sort((x, y) => y.tahap - x.tahap), 5), cedera = tanpaKembar(b.filter((x) => x.cedera), 4);
  const pemain = fpl ? fpl.isi.pemain.filter((p) => p.t === v.fpl) : [], andalan = pemain.slice().sort((x, y) => y.poin - x.poin).slice(0, 3), absen = pemain.filter((p) => p.kabar && 'ids'.includes(p.status) && p.menit > 0);
  return (
    <>
      <DataSeo isi={dataKlub(k)} />
      <Poster stadion={k}>
        <div className="kepk"><span className="plt"><Lambang k={k} w={150} /></span><div><h1>{v.nama}</h1><p style={{ marginTop: 12, fontSize: 18 }}>{v.julukan && `${v.julukan}, `}<Link href={`/klub?liga=${v.liga}`}>{LIGA[v.liga]}</Link></p></div></div>
        <dl className="fakta">
          {pos >= 0 && <div><dt>Klasemen</dt><dd><b>Peringkat {pos + 1}</b>{klas[pos].poin} poin dari {klas[pos].main} laga</dd></div>}
          {n && <div><dt>Berikutnya</dt><dd><b>{namaSisi(n.h.k === k ? n.a : n.h)}</b>{n.h.k === k ? 'Kandang' : 'Tandang'}, {pendek(n.d)} WIB</dd></div>}
          {v.stadion && <div><dt>Stadion</dt><dd><b>{v.stadion}</b>{v.kapasitas && `${v.kapasitas.toLocaleString('id-ID')} kursi`}</dd></div>}
          {v.berdiri && <div><dt>Berdiri</dt><dd><b>{v.berdiri}</b></dd></div>}
        </dl>
      </Poster>
      <Band><div className="g2 kiri">
        <div><BeritaUtama b={u} tanpa={k} /><div className="jarak"><DaftarBerita isi={s} tanpa={k} kosong={u ? '' : 'Belum ada berita dalam dua minggu terakhir.'} /></div></div>
        <div>
          {laga.length > 0 && <><h2>Laga</h2><ul>{[...nanti.slice(0, 3), ...usai].map((x) => <BarisLaga key={x.id} l={x} k={k} kapan={x.status === 'nanti' ? `${pendek(x.d)} WIB` : pendek(x.d)} />)}</ul></>}
          <div className={laga.length ? 'jarak' : ''}><h2>Transfer</h2><DaftarBerita isi={transfer} foto={false} tanpa={k} kosong="Tidak ada kabar transfer dalam dua minggu terakhir." /></div>
          <div className="jarak"><h2>Cedera</h2>{absen.length > 0 ? <ul className="l">{absen.map((p) => <li key={p.id}><span><b>{p.n}</b><br /><small lang="en">{p.kabar}</small></span></li>)}</ul> : <DaftarBerita isi={cedera} foto={false} tanpa={k} kosong="Tidak ada kabar cedera dalam dua minggu terakhir." />}</div>
        </div>
      </div></Band>
      {andalan.length > 0 && <Band lap><div className="g2"><div><h2>Pemain FPL terbaik {v.nama}</h2><p style={{ fontSize: 18 }}>Diurutkan dari total poin musim ini.</p><Link className="btn" href="/lab">Buka Lab</Link></div><div className="ptn">{andalan.map((p) => <div key={p.id}><b>{p.poin}</b><strong>{p.n}</strong><small>£{des(p.harga)} juta</small><Gambar src={fotoPemain(p)} w={110} h={140} /></div>)}</div></div></Band>}
      {skuad.length > 0 && <Band><h2>Skuad</h2><p>{skuad.length} pemain, dengan statistik di {LIGA[v.liga]} musim ini.</p><DaftarPemain isi={skuad} tanpaKlub /></Band>}
      {klas.length > 0 && <Band><h2>Klasemen {LIGA[v.liga]}</h2><Klasemen isi={klas} aku={k} /></Band>}
    </>
  );
}
