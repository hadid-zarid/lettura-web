import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Band, DaftarBerita, Garis, Warna } from '@/komponen/ui';
import { tanpaKembar } from '@/lib/baca';
import { ambilBerita, ambilFplTersimpan, urutPenting } from '@/lib/data';
import { klasemen, type Fpl } from '@/lib/fpl';
import { KLUB, LIGA } from '@/lib/klub';
import { pendek } from '@/lib/waktu';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ k: string }> };
const ada = (k: string) => Object.hasOwn(KLUB, k);

export async function generateMetadata({ params }: P): Promise<Metadata> { const { k } = await params; return { title: ada(k) ? KLUB[k].nama : 'Klub' }; }

function DataFpl({ d, t }: { d: Fpl; t: string }) {
  const laga = d.laga.filter((l) => l.h === t || l.a === t), nanti = laga.filter((l) => !l.usai && l.ko).sort((a, b) => a.ko!.localeCompare(b.ko!)).slice(0, 5);
  const usai = laga.filter((l) => l.usai && l.ko).sort((a, b) => b.ko!.localeCompare(a.ko!)).slice(0, 5), absen = d.pemain.filter((p) => p.t === t && p.kabar && 'ids'.includes(p.status));
  return (
    <Band><div className="g3">
      <div><h2>Jadwal</h2><ul className="l">{nanti.map((l) => <li key={l.h + l.a}><span>{d.tim[l.h]} – {d.tim[l.a]}</span><span>{pendek(l.ko!)}</span></li>)}</ul></div>
      <div><h2>Hasil</h2><ul className="l">{usai.map((l) => <li key={l.h + l.a}><span>{d.tim[l.h]} – {d.tim[l.a]}</span><span>{l.sh}–{l.sa}</span></li>)}</ul></div>
      <div><h2>Absen</h2>{absen.length ? <ul className="l">{absen.map((p) => <li key={p.id}><span><b>{p.n}</b><br /><small lang="en">{p.kabar}</small></span></li>)}</ul> : <p className="mut">Tidak ada yang dilaporkan FPL.</p>}</div>
    </div></Band>
  );
}

export default async function HalamanKlub({ params }: P) {
  const { k } = await params;
  if (!ada(k)) notFound();
  const v = KLUB[k], [b, fpl] = await Promise.all([ambilBerita({ klub: k, n: 200, hari: 10 }), v.fpl ? ambilFplTersimpan() : null]);
  const pos = fpl && v.fpl ? klasemen(fpl.isi).findIndex((r) => r.t === v.fpl) + 1 : 0;
  const transfer = b.filter((x) => x.tahap > 0).sort((x, y) => y.tahap - x.tahap), cedera = b.filter((x) => x.cedera);
  return (
    <>
      <section className="band lap poster"><Garis /><div className="in" style={{ position: 'relative' }}><h1 className="brs"><Warna k={k} />{v.nama}</h1><p style={{ marginTop: 16, fontSize: 18 }}><Link href={`/klub?liga=${v.liga}`}>{LIGA[v.liga]}</Link>{pos > 0 && `, peringkat ${pos}`}</p></div></section>
      <Band><div className="g2 kiri">
        <div><h2>Berita</h2><DaftarBerita isi={tanpaKembar(urutPenting(b), 14)} besar tanpa={k} /></div>
        <div><h2>Transfer</h2><DaftarBerita isi={tanpaKembar(transfer, 7)} tanpa={k} kosong="Tidak ada kabar transfer dalam sepuluh hari terakhir." /><h2 style={{ marginTop: 36 }}>Cedera</h2><DaftarBerita isi={tanpaKembar(cedera, 5)} tanpa={k} kosong="Tidak ada kabar cedera dalam sepuluh hari terakhir." /></div>
      </div></Band>
      {fpl && v.fpl && fpl.isi.tim[v.fpl] && <DataFpl d={fpl.isi} t={v.fpl} />}
    </>
  );
}
