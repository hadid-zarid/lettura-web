import type { Metadata } from 'next';
import { DataSeo } from '@/komponen/data-seo';
import { dataPemain, jalurPemain, layakIndeks, seo } from '@/lib/seo';
import { unstable_cache } from 'next/cache';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FotoPemain } from '@/komponen/pemain';
import { KartuRumor } from '@/komponen/rumor';
import { Band, BeritaUtama, DaftarBerita, Lambang, pisahUtama, Poster } from '@/komponen/ui';
import { tanpaKembar, type Berita } from '@/lib/baca';
import { ambilBeritaKata, ambilFplTersimpan, ambilIndeks, ambilPemainLiga } from '@/lib/data';
import { ambilBeritaNama, ambilDetail, bacaIsu, ISU, type Detail, type Isu } from '@/lib/detail';
import { LIGA, namaKlub } from '@/lib/klub';
import { POSISI, type PemainLiga } from '@/lib/pemain';
import { nilaiRumor } from '@/lib/radar';
import { kataCari, sebutan } from '@/lib/sebut';
import { des, tanggalPendek, tanggalLahir } from '@/lib/waktu';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;
type P = { params: Promise<{ id: string }> };

async function cari(params: P['params']): Promise<PemainLiga | undefined> {
  let id = (await params).id;
  try { id = decodeURIComponent(id); } catch { return undefined; }
  return (await ambilPemainLiga(Object.keys(LIGA))).find((p) => p.id === id);
}
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await cari(params); if (!p) return { title: 'Pemain' }; const k = namaKlub(p.k); return seo({ judul: `${p.n} (${k}): statistik dan berita`, uraian: `Statistik ${p.n} bersama ${k} di ${LIGA[p.l]} musim ini, berita terbaru, kabar cedera, dan rumor transfernya.`, jalur: jalurPemain(p), indeks: layakIndeks(p) }); }

const detail = unstable_cache((id: string, k: string, l: string, tk?: string) => ambilDetail({ id, k, l, tk }), ['detail-pemain'], { revalidate: 3 * 3600 });
const beritaNama = unstable_cache((p: PemainLiga, kembar: boolean) => ambilBeritaNama(p, kembar), ['berita-pemain'], { revalidate: 1800 });
const HASIL = { M: ['mng', 'Menang'], S: ['sri', 'Seri'], K: ['klh', 'Kalah'] } as const;

async function BeritaPemain({ p }: { p: PemainLiga }) {
  const { semua, indeks } = await ambilIndeks(), kembar = semua.filter((x) => x.n === p.n).length > 1;
  const [db, gn] = await Promise.all([ambilBeritaKata(kataCari(p)), beritaNama(p, kembar).catch(() => null)]);
  const sebut = new Map(db.map((b) => [b, sebutan(b.judul, b.klub, indeks)])), milik = db.filter((b) => sebut.get(b)!.some((x) => x.id === p.id)), judul = new Set<string>();
  // Berita dari RSS didahulukan karena punya foto; judul yang sama dari Google dilewati.
  const semuanya: Berita[] = [...milik, ...(gn ?? [])].filter((b) => { const j = b.judul.toLowerCase(); return !judul.has(j) && judul.add(j); }).sort((a, b) => b.terbit.localeCompare(a.terbit));
  // Berita tersimpan dihitung lebih dulu supaya suhunya sama dengan di Radar.
  const batas = Date.now() - 14 * 864e5, baru = (b: Berita) => Date.parse(b.terbit) > batas;
  const rumor = nilaiRumor(p, milik.filter((b) => baru(b) && sebut.get(b)!.length <= 2)) ?? nilaiRumor(p, semuanya.filter(baru)), [u, s] = pisahUtama(tanpaKembar(semuanya, 400));
  const isu = (Object.keys(ISU) as Isu[]).map((i) => [i, tanpaKembar(semuanya.filter((b) => bacaIsu(b) === i), 6)] as const).filter(([i, a]) => a.length && !(i === 'transfer' && rumor));
  return (
    <div className="g2 kiri">
      <div>
        <h2>Berita</h2>
        {gn === null && <p className="mut">Google News sedang tidak bisa dibaca, jadi yang tampil hanya berita yang tersimpan di Lettura.</p>}
        {u ? <><p>{semuanya.length} judul menyebut {p.n}{p.l.startsWith('idn') ? ' dalam enam bulan terakhir' : ' dalam sebulan terakhir'}. Yang ceritanya sama ditampilkan sekali.</p>
          <BeritaUtama b={u} tanpa={p.k} /><div className="jarak"><DaftarBerita isi={s.slice(0, 15)} tanpa={p.k} kosong="" /></div>
          {s.length > 15 && <details><summary>{s.length - 15} berita lainnya</summary><DaftarBerita isi={s.slice(15)} tanpa={p.k} foto={false} /></details>}</>
          : <p>Belum ada judul berita yang menyebut {p.n}.</p>}
      </div>
      <div className="isu">
        <h2>Isu</h2>
        <p className="mut">Dikelompokkan dari kata di judul, jadi cek artikelnya sebelum percaya.</p>
        {rumor && <div className="jarak-k"><h3>Rumor transfer</h3><KartuRumor r={rumor} penuh /><p style={{ marginTop: 10 }}><Link href="/radar#suhu">Arti suhunya</Link></p></div>}
        {isu.map(([i, a]) => <div key={i} className="jarak-k"><h3>{ISU[i]}</h3><DaftarBerita isi={a} foto={false} tanpa={p.k} /></div>)}
        {!rumor && !isu.length && <p>Tidak ada isu transfer, cedera, kontrak, atau sanksi yang terbaca.</p>}
      </div>
    </div>
  );
}

const Sel = ({ n }: { n: number | null }) => <td className="n">{n ?? '–'}</td>;
async function DetailPemain({ janji, p }: { janji: Promise<Detail | null>; p: PemainLiga }) {
  const d = await janji;
  if (!d) return <Band><h2>Statistik</h2><p>Sumber statistiknya sedang tidak bisa dibaca. Coba buka lagi beberapa menit lagi.</p></Band>;
  const indo = p.l.startsWith('idn');
  return (
    <>
      {d.stat.length > 0 && <Band><h2>Statistik per kompetisi</h2><div className="scroll"><table>
        <thead><tr><th>Kompetisi</th>{indo && <th>Klub</th>}<th className="n">{indo ? 'Main' : 'Starter'}</th><th className="n">Gol</th>{!indo && <><th className="n">Assist</th><th className="n">Tembakan</th><th className="n">Tepat sasaran</th></>}<th className="n">Kartu kuning</th><th className="n">Kartu merah</th></tr></thead>
        <tbody>{d.stat.map((s, i) => <tr key={i}><td><b>{s.nama}</b></td>{indo && <td>{s.klub}</td>}<td className="n">{s.main}</td><td className="n"><b>{s.gol}</b></td>{!indo && <><Sel n={s.as} /><Sel n={s.tembak} /><Sel n={s.tepat} /></>}<td className="n">{s.kk}</td><td className="n">{s.km}</td></tr>)}</tbody>
      </table></div></Band>}
      {(d.laga.length > 0 || d.karier.length > 0) && <Band><div className={d.karier.length ? 'g2 kiri' : ''}>
        {d.laga.length > 0 && <div><h2>Laga di {LIGA[p.l]}</h2><div className="scroll"><table>
          <thead><tr>{!indo && <th>Tanggal</th>}<th>Lawan</th><th className="n">Hasil</th><th className="n">Gol</th>{!indo && <><th className="n">Assist</th><th className="n">Tembakan</th></>}<th className="n">Kartu</th></tr></thead>
          <tbody>{d.laga.map((x) => <tr key={x.id}>{x.d && <td style={{ whiteSpace: 'nowrap' }}>{tanggalPendek(x.d)}</td>}<td><b>{x.lawan}</b> <small>{x.tandang ? 'tandang' : 'kandang'}</small></td>
            <td className="n"><span className={`hsl ${x.hasil ? HASIL[x.hasil][0] : ''}`} title={x.hasil ? HASIL[x.hasil][1] : undefined}>{x.skor}</span></td><td className="n">{x.gol > 0 ? <b>{x.gol}</b> : 0}</td>{!indo && <><Sel n={x.as} /><Sel n={x.tembak} /></>}<td className="n">{x.km ? <span className="t r">Merah</span> : x.kk ? <span className="t w2">Kuning</span> : '–'}</td></tr>)}</tbody>
        </table></div>{indo && <p className="mut" style={{ marginTop: 10 }}>I.League tidak mencantumkan tanggal laganya.</p>}</div>}
        {d.karier.length > 0 && <div><h2>Riwayat tim</h2><ul className="l">{d.karier.map((k, i) => <li key={i}><span><b>{k.nama}</b></span><span>{k.masa}</span></li>)}</ul></div>}
      </div></Band>}
    </>
  );
}

async function Badan({ janji }: { janji: Promise<Detail | null> }) {
  const d = await janji;
  if (!d) return null;
  return <>{d.lahir && <div><dt>Lahir</dt><dd><b>{tanggalLahir(d.lahir)}</b></dd></div>}{d.tinggi && <div><dt>Tinggi</dt><dd><b>{d.tinggi} cm</b>{d.berat && `${d.berat} kg`}</dd></div>}</>;
}
/** I.League memberi angka main yang berbeda di halaman klub dan halaman pemain. Yang dipakai angka di tabel statistiknya. */
async function MainGol({ janji, p }: { janji: Promise<Detail | null>; p: PemainLiga }) {
  const d = p.l.startsWith('idn') ? await janji : null, kini = d?.stat.find((s) => s.nama.includes('2026-27') && (p.l === 'idn' ? /Super League/ : /Championship/).test(s.nama)), gol = p.gol ?? kini?.gol;
  return <><div><dt>Main</dt><dd><b>{kini?.main ?? p.main}</b>{LIGA[p.l]} musim ini</dd></div>{gol != null && <div><dt>Gol</dt><dd><b>{gol}</b>{p.as != null && `${p.as} assist`}</dd></div>}</>;
}

export default async function HalamanDetail({ params }: P) {
  const p = await cari(params);
  if (!p) notFound();
  const janji = detail(p.id, p.k, p.l, p.tk).catch(() => null), kode = p.l === 'eng' ? /110x140\/(\d+)\.png/.exec(p.foto ?? '')?.[1] : undefined, fpl = kode ? await ambilFplTersimpan().catch(() => null) : null, f = fpl?.isi.pemain.find((x) => x.kode === Number(kode));
  return (
    <>
      <DataSeo isi={dataPemain(p)} />
      <Poster stadion={p.k}>
        <div className="kepk"><div className="pm-b"><FotoPemain p={p} /></div><div><h1>{p.n}</h1><p className="pm-k"><Link href={`/klub/${p.k}`}><Lambang k={p.k} w={30} />{namaKlub(p.k)}</Link><Link href={`/pemain?liga=${p.l}`}>{LIGA[p.l]}</Link></p></div></div>
        <dl className="fakta">
          {(p.pos || p.no) && <div><dt>{p.pos ? 'Posisi' : 'Nomor'}</dt><dd><b>{p.pos ? POSISI[p.pos] : p.no}</b>{p.pos && p.no && `Nomor ${p.no}`}</dd></div>}
          {(p.umur || p.neg) && <div><dt>Usia dan negara</dt><dd><b>{p.umur ? `${p.umur} tahun` : p.neg}</b>{p.umur && p.neg}</dd></div>}
          <Suspense><MainGol janji={janji} p={p} /></Suspense>
          <Suspense><Badan janji={janji} /></Suspense>
        </dl>
      </Poster>
      <Band><Suspense fallback={<p role="status">Mencari berita {p.n}…</p>}><BeritaPemain p={p} /></Suspense></Band>
      {f && <Band lap><h2>Di FPL</h2><dl className="fakta"><div><dt>Harga</dt><dd><b>£{des(f.harga)} juta</b>dimiliki {des(f.milik)}%</dd></div><div><dt>Total poin</dt><dd><b>{f.poin}</b></dd></div>{fpl!.isi.gw && <div><dt>Proyeksi GW{fpl!.isi.gw}</dt><dd><b>{des(f.ep)} poin</b>peluang 10+ poin {Math.round(f.p10)}%</dd></div>}{f.kabar && <div><dt>Kabar dari FPL</dt><dd lang="en">{f.kabar}</dd></div>}</dl></Band>}
      <Suspense fallback={<Band><p role="status">Mengambil statistik dan riwayat laga…</p></Band>}><DetailPemain janji={janji} p={p} /></Suspense>
    </>
  );
}
