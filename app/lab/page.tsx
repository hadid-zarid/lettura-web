import type { Metadata } from 'next';
import { seo } from '@/lib/seo';
import Link from 'next/link';
import { Gambar } from '@/komponen/gambar';
import { AsetMentereng, BedaSolio, Cedera, JalanKeTarget, Kapten, Keputusan, Kondisi, LagaPekan, Lapangan, ManajerLain, SeribuTeratas, type BeritaPemain } from '@/komponen/lab';
import { Logo } from '@/komponen/logo';
import { Band, Lambang, Poster } from '@/komponen/ui';
import { ambilBerita, ambilFplTersimpan, ambilIndeks, ambilPengaturan, ambilRadar, ambilTeratasTersimpan } from '@/lib/data';
import { ambilSkuad, fotoPemain, jadwalTermudah, jersey, POSISI, type Fpl, type Pemain, type Skuad } from '@/lib/fpl';
import { ingat } from '@/lib/ingat';
import { klubDariFpl } from '@/lib/klub';
import type { PemainLiga } from '@/lib/pemain';
import { urutLettura } from '@/lib/proyeksi';
import type { Rumor } from '@/lib/radar';
import { aset, jalur, NAMA_CHIP, saran, susunan, type Saran } from '@/lib/saran';
import { sebutan } from '@/lib/sebut';
import { harapanTeratas } from '@/lib/teratas';
import { des, lalu, lengkap, sisa } from '@/lib/waktu';

export async function generateMetadata(): Promise<Metadata> {
  const gw = (await ambilFplTersimpan().catch(() => null))?.isi.gw, k = gw ? ` GW${gw}` : '';
  return seo({ judul: `Proyeksi poin FPL${k}: kapten, transfer, dan chip`, uraian: `Proyeksi poin Fantasy Premier League${k}: pilihan kapten, saran transfer dan chip, pemain cedera, serta perkiraan gol tiap laga, dengan alasannya.`, jalur: '/lab' });
}
export const dynamic = 'force-dynamic';

const bul = (x: number) => Math.round(x);
/** Peluang main dan kepemilikan sama untuk semua pengunjung, jadi hasil hitungan satu tim disimpan sebentar di ingatan server. */
const hitung = (id: number, d: Fpl, versi: string) => ingat(`lab:${id}:${versi}`, async () => { const s = await ambilSkuad(id, d); return { s, q: d.gw ? saran(d, s) : null }; });

/** Kabar cedera dari berita, dan rumor pindah dari Radar, untuk pemain yang ada di FPL. */
async function kabarPemain(d: Fpl): Promise<{ berita: Map<number, BeritaPemain[]>; rumor: { p: Pemain; r: Rumor }[] }> {
  const [b, radar, { indeks }] = await Promise.all([ambilBerita({ liga: ['eng'], cedera: true, hari: 14, n: 300 }), ambilRadar(), ambilIndeks()]);
  const kode = new Map(d.pemain.map((p) => [String(p.kode), p])), fpl = (x: PemainLiga) => (x.l === 'eng' ? kode.get(/110x140\/(\d+)\.png/.exec(x.foto ?? '')?.[1] ?? '') : undefined), berita = new Map<number, BeritaPemain[]>();
  for (const x of b) for (const y of sebutan(x.judul, x.klub, indeks)) { const p = fpl(y); if (p) berita.set(p.id, [...(berita.get(p.id) ?? []), x]); }
  return { berita, rumor: radar.rumor.flatMap((r) => { const p = !r.datang && !r.kontrak && r.tahap >= 3 && r.suhu >= 40 ? fpl(r.p) : undefined; return p ? [{ p, r }] : []; }).slice(0, 8) };
}

function Tim({ s, d, q }: { s: Skuad; d: Fpl; q: Saran }) {
  const semua = [...s.xi, ...s.cadangan], fh = q.freehit ?? (q.chip.kini === 'wildcard' ? q.wildcard!.skuad : null), biasa = susunan(q.gerak && !fh ? q.sesudah : semua), kap = urutLettura(biasa.xi)[0];
  return (
    <Band id="tim">
      {fh && <><h2>Skuad {NAMA_CHIP[q.chip.kini!]}, GW{d.gw}</h2>
        <p>Formasi {fh.formasi}, harga £{des(fh.harga)} juta. Dicari dari semua pemain dalam batas dana Anda, paling banyak tiga pemain per klub.</p>
        <div className="g2 kiri"><Lapangan d={d} xi={q.xi} cadangan={q.cadangan} kapten={q.kapten[0]?.id} />
          <ul className="l">{q.xi.map((p) => { const a = p.alasan[0]; return <li key={p.id}><span>{p.n} <small>£{des(p.harga)}{a && `, ${a.lawan} ${a.kandang ? 'K' : 'T'}`}</small>{semua.some((x) => x.id === p.id) && <> <span className="t">sudah Anda punya</span></>}</span><span>{des(p.ep)}</span></li>; })}</ul></div></>}
      <h2 className={fh ? 'jarak' : undefined}>{fh ? 'Skuad Anda sekarang' : q.gerak ? 'Susunan setelah transfer' : 'Susunan terbaik dari skuad'}</h2>
      <p>Transfer yang Anda buat setelah deadline terakhir belum terlihat, karena FPL baru membukanya setelah deadline berikutnya.</p>
      <div className="g2 kiri">
        <Lapangan d={d} xi={biasa.xi} cadangan={biasa.cadangan} kapten={kap?.id} />
        <div>
          <h3>{s.nama}</h3>
          <ul className="l">
            <li><span>Peringkat dunia</span><span>{s.peringkat?.toLocaleString('id-ID') ?? '-'}</span></li>
            <li><span>Total poin</span><span>{s.total.toLocaleString('id-ID')}</span></li>
            <li><span>Poin GW{s.gw}</span><span>{s.poinGw}</span></li>
            <li><span>Nilai tim, termasuk sisa dana</span><span>£{des(s.nilai)} juta</span></li>
            <li><span>Dana kalau semua pemain dijual</span><span>£{des(semua.reduce((j, p) => j + (s.jual[p.id] ?? p.harga), 0) + s.bank)} juta</span></li>
            <li><span>Sisa dana</span><span>£{des(s.bank)} juta</span></li>
            <li><span>Transfer gratis</span><span>{s.ft}</span></li>
            <li><span>Chip tersisa</span><span>{q.chip.tersisa.map((c) => NAMA_CHIP[c.nama] ?? c.nama).join(', ') || 'tidak ada'}</span></li>
            <li><span>Poin harapan, termasuk kapten</span><span>{des(biasa.xp + biasa.kapten)}</span></li>
          </ul>
        </div>
      </div>
    </Band>
  );
}

export default async function Lab({ searchParams }: { searchParams: Promise<{ tim?: string }> }) {
  const [{ tim }, simpan, atur, teratas] = await Promise.all([searchParams, ambilFplTersimpan(), ambilPengaturan(), ambilTeratasTersimpan()]);
  if (!simpan?.isi.golTim) return <Band><h1>Lab</h1><p>Data FPL belum diambil, atau masih bentuk lama. Buka <Link href="/pengaturan">Pengaturan</Link>, lalu pilih Ambil data FPL.</p></Band>;
  const d = simpan.isi, id = tim && /^\d{1,9}$/.test(tim) && Number(tim) > 0 ? Number(tim) : atur.id_tim;
  let skuad: Skuad | null = null, q: Saran | null = null, galat = tim && id !== Number(tim) ? 'ID tim harus berupa angka.' : '';
  if (id && !galat) try { ({ s: skuad, q } = await hitung(id, d, simpan.diperbarui)); } catch (e) { console.error('skuad', e); galat = 'Skuad tim ini gagal dibaca dari FPL. Cek ID timnya, atau coba lagi beberapa menit lagi.'; }
  const kabar = await kabarPemain(d).catch((e) => { console.error('kabar pemain', e); return { berita: new Map<number, BeritaPemain[]>(), rumor: [] }; });
  const semua = skuad ? [...skuad.xi, ...skuad.cadangan] : null, A = d.gw ? aset(d, skuad && semua ? { ...skuad, semua } : null) : [], J = skuad && teratas ? jalur(d, skuad.riwayat, teratas.garis) : null, vonis = new Map(A.flatMap((a) => (a.vonis ? [[a.p.id, a.vonis] as const] : [])));
  const menu = [skuad && q && ['keputusan', 'Keputusan'], J && ['jalan', 'Jalan ke 100 ribu'], d.gw && ['kapten', 'Kapten'], d.gw && ['aset', 'Aset mentereng'], skuad && q && ['tim', 'Tim Anda'], teratas && ['seribu', '1.000 teratas'], d.prediksi.length && ['laga', 'Laga'], ['cedera', 'Cedera'], ['manajer', 'Manajer lain'], ['solio', 'Beda dengan Solio'], ['teratas', 'Proyeksi'], ['jadwal', 'Jadwal']].filter(Boolean) as [string, string][];
  const lima = d.gw ? [0, 1, 2, 3, 4, 5].map((x) => d.gw! + x).filter((x) => x <= 38) : [], jadwal = jadwalTermudah(d), gws = d.gw ? [0, 1, 2, 3, 4].map((x) => d.gw! + x).filter((x) => x <= 38) : [];
  return (
    <>
      <Poster stadion={d.gw ? klubDariFpl(d.laga.filter((l) => l.gw === d.gw && l.ko).sort((a, b) => a.ko!.localeCompare(b.ko!))[0]?.h ?? '') ?? 'arsenal' : 'arsenal'}>
        <div className="lab1" style={{ marginBottom: 22 }}><Logo lab /></div>
        {d.gw && d.deadline ? <><h1>GW{d.gw}: {q?.kapten[0] ? `${q.chip.kini ? `${NAMA_CHIP[q.chip.kini]}, ` : ''}kapten ${q.kapten[0].n}` : sisa(d.deadline)}</h1><p style={{ marginTop: 16, fontSize: 18 }}>Deadline {lengkap(d.deadline)}{q && `, ${sisa(d.deadline)}`}</p></> : <h1>Musim sudah selesai</h1>}
        <small>Data FPL diperbarui {lalu(simpan.diperbarui)}.</small>
        <nav className="ank" aria-label="Bagian Lab">{menu.map(([k, n]) => <a key={k} href={`#${k}`}>{n}</a>)}</nav>
      </Poster>
      <Band id="skuad">
        <h2>{skuad ? skuad.nama : 'Masukkan ID tim Anda'}</h2>
        <p>{skuad ? 'Semua saran di bawah dihitung untuk tim ini. Ganti ID-nya untuk melihat tim lain, misalnya lawan H2H.' : 'Keputusan chip, transfer, dan jalan ke 100 ribu dihitung dari skuad Anda sendiri. ID tim ada di alamat halaman Points di situs FPL, setelah kata entry.'}</p>
        <form className="ctl" action="/lab"><input name="tim" inputMode="numeric" pattern="[0-9]+" defaultValue={id ?? ''} placeholder="Contoh: 1234567" aria-label="ID tim FPL" required /><button type="submit">Tampilkan</button></form>
        {galat && <p className="pesan" role="alert">{galat}</p>}
        {!atur.id_tim && <p className="mut">Supaya tidak perlu diketik lagi, simpan ID-nya di <Link href="/pengaturan">Pengaturan</Link>.</p>}
      </Band>
      {skuad && q && <Keputusan d={d} s={skuad} q={q} J={J} T={teratas} harapan={teratas ? harapanTeratas(d, teratas) : null} />}
      {J && <JalanKeTarget d={d} J={J} q={q} />}
      {d.gw && <Kapten d={d} a={q ? q.kapten : urutLettura(d.pemain.filter((p) => p.ep > 0))} milik={!!q} />}
      {d.gw && <AsetMentereng d={d} a={A} />}
      {skuad && q && <Tim s={skuad} d={d} q={q} />}
      {teratas && <SeribuTeratas d={d} T={teratas} skuad={semua} />}
      {d.prediksi.length > 0 && <LagaPekan d={d} />}
      <Cedera d={d} skuad={semua} berita={kabar.berita} rumor={kabar.rumor} />
      <ManajerLain d={d} vonis={vonis} />
      <BedaSolio d={d} />
      <Band id="teratas">
        <h2>Pemain teratas per posisi</h2>
        <p>Angka besarnya adalah proyeksi Lettura untuk GW{d.gw}: rata-rata poin kalau setiap laga dimainkan 6.000 kali. Persennya adalah peluang mendapat 10 poin atau lebih.</p>
        <div className="tops">
          {[1, 2, 3, 4].map((q) => { const [u, ...lain] = urutLettura(d.pemain.filter((p) => p.pos === q && p.ep > 0)).slice(0, 7); return u && (
            <div key={q}><h3>{POSISI[q]}</h3>
              <div className="top1"><div><b>{des(u.ep)}</b><strong>{u.n}</strong> <Kondisi p={u} /><br /><small>{d.tim[u.t]}, £{des(u.harga)} juta, 10+ poin {bul(u.p10)}%</small></div><Gambar src={fotoPemain(u)} w={110} h={140} /></div>
              <ul>{lain.map((p) => <li className="tp" key={p.id}><Gambar src={jersey(d, p)} w={30} h={40} ganti={<span />} /><span><strong>{p.n}</strong> <Kondisi p={p} /><small>{p.t}, £{des(p.harga)} juta, 10+ poin {bul(p.p10)}%</small></span><b>{des(p.ep)}</b></li>)}</ul></div>
          ); })}
        </div>
      </Band>
      {lima.length > 0 && <Band id="proyeksi">
        <h2>Enam pekan ke depan</h2>
        <p>Dua puluh pemain dengan jumlah proyeksi terbesar. Kolom FPL adalah angka dari situs FPL untuk GW{d.gw}, sebagai pembanding: angka itu sangat mengikuti performa terakhir.</p>
        <div className="scroll"><table className="jdw">
          <thead><tr><th>Pemain</th><th className="n">Harga</th>{lima.map((g) => <th className="n" key={g}>GW{g}</th>)}<th className="n">Jumlah</th><th className="n">10+</th><th className="n">FPL</th></tr></thead>
          <tbody>{d.pemain.map((p) => ({ p, j: p.xp.reduce((x, y) => x + y, 0) })).sort((a, b) => b.j - a.j).slice(0, 20).map(({ p, j }) => <tr key={p.id}><td><b>{p.n}</b> <small>{p.t}</small> <Kondisi p={p} /></td><td className="n">£{des(p.harga)}</td>{lima.map((g, i) => <td className="n" key={g}>{des(p.xp[i] ?? 0)}</td>)}<td className="n"><b>{des(j)}</b></td><td className="n">{bul(p.p10)}%</td><td className="n">{des(p.epFpl)}</td></tr>)}</tbody>
        </table></div>
        <h3 className="jarak">Cara menghitungnya</h3>
        <p>Kekuatan serang dan bertahan tiap tim dihitung dari xG dan gol musim ini serta odds pertandingan, lalu gol tiap laga diacak dan dibagikan ke pemain menurut xG dan xA-nya. Menit main, clean sheet, penyelamatan, kontribusi bertahan, kartu, dan bonus ikut dihitung. Kabar cedera dibaca dari FPL.</p>
        <p>Diuji pada GW11–16 musim 2026/27 dengan data sebelum tiap pekan: kapten pilihannya rata-rata mendapat 6,5 poin sebelum dikali dua, dibanding 6,0 kalau memilih rata-rata musim tertinggi dan 2,7 kalau memilih rata-rata empat pekan terakhir. Itu baru enam pekan, jadi keberuntungan masih besar pengaruhnya.</p>
      </Band>}
      {gws.length > 0 && (
        <Band id="jadwal">
          <h2>Jadwal termudah, GW{gws[0]}–{gws[gws.length - 1]}</h2>
          <p>Diurutkan dari rata-rata tingkat kesulitan FPL (1 termudah, 5 tersulit). K berarti kandang, T tandang.</p>
          <div className="scroll"><table className="jdw">
            <thead><tr><th>Klub</th>{gws.map((g) => <th key={g}>GW{g}</th>)}<th className="n">Rata-rata</th></tr></thead>
            <tbody>{jadwal.map((j) => { const k = klubDariFpl(j.t); return (
              <tr key={j.t}><td>{k ? <Link href={`/klub/${k}`}><Lambang k={k} w={28} />{d.tim[j.t]}</Link> : d.tim[j.t]}</td>
                {gws.map((g) => <td key={g}>{j.laga.filter((l) => l.gw === g).map((l, i) => <span key={i} className={`sul s${l.sulit}`} title={`Kesulitan ${l.sulit}`}>{l.lawan} {l.kandang ? 'K' : 'T'}</span>)}{!j.laga.some((l) => l.gw === g) && <span className="mut">libur</span>}</td>)}
                <td className="n">{j.laga.length ? des(j.rata) : '-'}</td></tr>
            ); })}</tbody>
          </table></div>
        </Band>
      )}
    </>
  );
}
