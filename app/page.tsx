import type { Metadata } from 'next';
import { DataSeo } from '@/komponen/data-seo';
import { dataSitus, seo } from '@/lib/seo';
import Link from 'next/link';
import { Gambar } from '@/komponen/gambar';
import { Logo } from '@/komponen/logo';
import { Band, BeritaUtama, DaftarBerita, Duel, Klasemen, Lambang, namaSisi, pisahUtama, Poster } from '@/komponen/ui';
import { tanpaKembar } from '@/lib/baca';
import { ambilBerita, ambilFplTersimpan, ambilLagaTersimpan, ambilPengaturan, urutPenting } from '@/lib/data';
import { fotoPemain } from '@/lib/fpl';
import { KLUB, KLUB_UTAMA, LIGA, namaKlub } from '@/lib/klub';
import { urutLettura } from '@/lib/proyeksi';
import { berikut, terakhir, type Pertandingan } from '@/lib/laga';
import { des, jam, lengkap, pendek, sisa, tanggal } from '@/lib/waktu';

const JUDUL = 'Lettura: berita bola, rumor transfer, dan proyeksi FPL';
export const metadata: Metadata = { ...seo({ judul: JUDUL, uraian: 'Berita Real Madrid, liga top Eropa, BRI Super League, dan Timnas Indonesia, ditambah rumor transfer serta proyeksi poin FPL.', jalur: '/' }), title: { absolute: JUDUL } };
export const dynamic = 'force-dynamic';
const EROPA = ['eng', 'esp', 'ita', 'ger', 'fra'];
const GBK = 'https://upload.wikimedia.org/wikipedia/en/thumb/7/7a/Asian_Games_2018_GBK_Stadium_10.jpg/960px-Asian_Games_2018_GBK_Stadium_10.jpg';

/** Hasil terakhir jadi poster selama empat hari, atau sampai laga berikutnya tinggal sehari. */
function pilihPoster(utama: Pertandingan[]) {
  const lalu = terakhir(utama), nanti = berikut(utama), n = nanti[0];
  const baru = lalu && Date.now() - Date.parse(lalu.d) < 4 * 864e5 && !(n && Date.parse(n.d) - Date.now() < 864e5);
  return { l: baru ? lalu : n ?? lalu, nanti: baru || !n ? nanti : nanti.slice(1) };
}

function judulLaga(l: Pertandingan) {
  const kandang = l.h.k === KLUB_UTAMA, lawan = namaSisi(kandang ? l.a : l.h);
  if (l.status === 'nanti') return kandang ? `${lawan} datang ke Bernabéu` : `Real Madrid ke kandang ${lawan}`;
  const x = (kandang ? l.h.skor : l.a.skor) ?? 0, y = (kandang ? l.a.skor : l.h.skor) ?? 0;
  if (l.status === 'main') return `Real Madrid ${x}–${y} ${lawan}, masih berjalan`;
  return `Real Madrid ${x > y ? 'menang' : x < y ? 'kalah' : 'imbang'} ${x}–${y} ${kandang ? 'lawan' : 'di kandang'} ${lawan}`;
}

export default async function Beranda() {
  const [utama, eropa, indonesia, timnas, fpl, atur, laga] = await Promise.all([
    ambilBerita({ klub: KLUB_UTAMA, n: 100 }), ambilBerita({ liga: EROPA, n: 700, hari: 3 }), ambilBerita({ liga: ['idn', 'idn2'], n: 150 }),
    ambilBerita({ timnas: true, n: 60 }), ambilFplTersimpan(), ambilPengaturan(), ambilLagaTersimpan(),
  ]);
  const pantau = await Promise.all(atur.klub_pantau.filter((k) => KLUB[k]).map(async (k) => ({ k, b: await ambilBerita({ klub: k, n: 30, hari: 14 }) })));
  const [rmU, rm] = pisahUtama(tanpaKembar(urutPenting(utama), 8)), transfer = tanpaKembar(utama.filter((b) => b.tahap > 0).sort((a, b) => b.tahap - a.tahap), 4);
  const { l, nanti } = pilihPoster(laga.utama), esp = laga.klasemen.esp ?? [], pos = esp.findIndex((x) => x.k === KLUB_UTAMA);
  const kapten = fpl ? urutLettura(fpl.isi.pemain.filter((p) => p.ep > 0)).slice(0, 3) : [];
  const [tU, tL] = pisahUtama(tanpaKembar(urutPenting(timnas), 6)), nTim = berikut(laga.timnas)[0];
  // Judul yang menyebut klub liga itu didahulukan; umpan media sering memuat liga lain juga.
  const dalam = (kl: string) => { const a = urutPenting(eropa.filter((b) => b.liga.includes(kl) && !b.klub.includes(KLUB_UTAMA))), ada = (b: (typeof a)[number]) => b.klub.some((k) => KLUB[k]?.liga === kl); return tanpaKembar([...a.filter(ada), ...a.filter((b) => !ada(b))], 7); };
  return (
    <>
      <DataSeo isi={dataSitus()} />
      <Poster stadion={l?.h.k && KLUB[l.h.k].foto ? l.h.k : KLUB_UTAMA}>
        {l ? <>
          <p className="kpt"><b>{l.lomba}</b> {tanggal(l.d)}{l.tempat && `, ${l.tempat}`}</p>
          <h1>{judulLaga(l)}</h1>
          <Duel l={l} tengah={l.status === 'nanti' ? jam(l.d) : `${l.h.skor ?? 0}–${l.a.skor ?? 0}`} />
        </> : <h1 style={{ marginBottom: 40 }}>Real Madrid</h1>}
        <dl className="fakta">
          {nanti.slice(0, 2).map((x, i) => <div key={x.id}><dt>{i ? 'Setelah itu' : 'Berikutnya'}, {x.lomba}</dt><dd><b>{namaSisi(x.h.k === KLUB_UTAMA ? x.a : x.h)}</b>{x.h.k === KLUB_UTAMA ? 'Kandang' : 'Tandang'}, {pendek(x.d)} WIB</dd></div>)}
          {pos >= 0 && <div><dt>Klasemen LaLiga</dt><dd><b>Peringkat {pos + 1}</b>{esp[pos].poin} poin{pos > 0 ? `, tertinggal ${esp[0].poin - esp[pos].poin} dari ${esp[0].k ? namaKlub(esp[0].k) : esp[0].nama}` : esp[1] ? `, unggul ${esp[0].poin - esp[1].poin}` : ''}</dd></div>}
        </dl>
      </Poster>

      <Band>
        <h2><Link href={`/klub/${KLUB_UTAMA}`}>Kabar dari Bernabéu</Link></h2>
        <div className="g2 kiri">
          <div><BeritaUtama b={rmU} tanpa={KLUB_UTAMA} /><div className="jarak"><DaftarBerita isi={rm.slice(0, 3)} tanpa={KLUB_UTAMA} kosong="" /></div></div>
          <div>
            {esp.length > 0 && <><h3>Papan atas LaLiga</h3><Klasemen isi={esp} n={10} aku={KLUB_UTAMA} /></>}
            {transfer.length > 0 && <div className="jarak"><h3>Bursa Real Madrid</h3><DaftarBerita isi={transfer} foto={false} tanpa={KLUB_UTAMA} /></div>}
          </div>
        </div>
      </Band>

      {fpl?.isi.gw && fpl.isi.deadline && (
        <Band lap><div className="g2">
          <div><Link href="/lab" className="lab1" aria-label="Lettura Lab"><Logo lab /></Link><h2>Deadline GW{fpl.isi.gw} {sisa(fpl.isi.deadline)}</h2><p style={{ fontSize: 18 }}>{lengkap(fpl.isi.deadline)}. Di samping ini tiga pemain dengan proyeksi poin terbaik menurut Lettura.</p><Link href="/lab" className="btn">Susun tim di Lab</Link></div>
          <div className="ptn">{kapten.map((p) => <div key={p.id}><b>{des(p.ep)}</b><strong>{p.n}</strong><small>{fpl.isi.tim[p.t]}, 10+ poin {Math.round(p.p10)}%</small><Gambar src={fotoPemain(p)} alt="" w={110} h={140} /></div>)}</div>
        </div></Band>
      )}

      <Band>
        <h2>Lima liga top Eropa</h2>
        <div className="liga5">
          {EROPA.map((kl) => { const [u, s] = pisahUtama(dalam(kl)); return kl === 'eng'
            ? <div key={kl} className="eng"><h3><Link href="/klub?liga=eng">{LIGA.eng}</Link></h3><BeritaUtama b={u} /><DaftarBerita isi={s.slice(0, 5)} /></div>
            : <div key={kl}><h3><Link href={`/klub?liga=${kl}`}>{LIGA[kl]}</Link></h3><BeritaUtama b={u} sedang /><DaftarBerita isi={s.slice(0, 3)} foto={false} kosong="" /></div>; })}
        </div>
      </Band>

      <Poster foto={GBK} merah>
        <div className="g2">
          <div><h2 style={{ fontSize: 'clamp(46px,7vw,92px)' }}><Link href="/timnas">Timnas Indonesia</Link></h2>
            {nTim ? <p style={{ fontSize: 18 }}><b>{namaSisi(nTim.h)} vs {namaSisi(nTim.a)}</b><br />{nTim.lomba}, {lengkap(nTim.d)}</p> : <p>Belum ada laga dalam dua bulan ke depan.</p>}
            <BeritaUtama b={tU} sedang /></div>
          <DaftarBerita isi={tL.slice(0, 5)} />
        </div>
      </Poster>

      <Band>
        <h2>Sepak bola Indonesia</h2>
        <div className="g2">
          {['idn', 'idn2'].map((kl) => { const [u, s] = pisahUtama(tanpaKembar(urutPenting(indonesia.filter((b) => b.liga.includes(kl) && !b.timnas)), 6)); return (
            <div key={kl}><h3><Link href={`/klub?liga=${kl}`}>{LIGA[kl]}</Link></h3><BeritaUtama b={u} sedang /><DaftarBerita isi={s.slice(0, 4)} kosong="" /></div>
          ); })}
        </div>
      </Band>

      {pantau.map(({ k, b }) => (
        <Poster key={k} stadion={k}><div className="g2">
          <div className="kepk" style={{ alignContent: 'start' }}><span className="plt"><Lambang k={k} w={130} /></span><div><h2><Link href={`/klub/${k}`}>{namaKlub(k)}</Link></h2><p>{LIGA[KLUB[k].liga]}{KLUB[k].stadion && `, ${KLUB[k].stadion}`}</p></div></div>
          <DaftarBerita isi={tanpaKembar(urutPenting(b), 4)} tanpa={k} kosong="Belum ada berita dalam dua minggu terakhir." />
        </div></Poster>
      ))}
    </>
  );
}
