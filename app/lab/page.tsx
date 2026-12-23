import type { Metadata } from 'next';
import Link from 'next/link';
import { Gambar } from '@/komponen/gambar';
import { Logo } from '@/komponen/logo';
import { Band, Lambang, Poster } from '@/komponen/ui';
import { ambilFplTersimpan, ambilPengaturan } from '@/lib/data';
import { ambilSkuad, fotoPemain, jadwalTermudah, jersey, POSISI, xiTerbaik, type Fpl, type Pemain, type Skuad } from '@/lib/fpl';
import { klubDariFpl } from '@/lib/klub';
import { SERI, seri as praktisSeri, urutLettura } from '@/lib/proyeksi';
import { des, des2, lalu, lengkap, sisa } from '@/lib/waktu';

export const metadata: Metadata = { title: 'Lab' };
export const dynamic = 'force-dynamic';

const Kondisi = ({ p }: { p: Pemain }) => (p.kabar ? <span className={`t ${p.peluang === 0 || 'iusn'.includes(p.status) ? 'r' : 'w2'}`} title={p.kabar}>{p.peluang == null ? 'dicek' : `${p.peluang}%`}</span> : null);

function Orang({ d, p, kapten }: { d: Fpl; p: Pemain; kapten?: boolean }) {
  return <div className="org">{kapten && <b className="kptn" title="Kapten">K</b>}<Gambar src={jersey(d, p)} w={66} h={87} /><span>{p.n}</span><i>{des(p.ep)}</i></div>;
}

const bul = (x: number) => Math.round(x);
/** Alasan dalam kalimat, langsung dari hasil simulasi. */
function Alasan({ d, p }: { d: Fpl; p: Pemain }) {
  return (
    <ul className="als">
      {p.alasan.map((a, i) => <li key={i}>{d.tim[p.t]} diperkirakan mencetak {des(a.gol)} gol {a.kandang ? 'di kandang' : 'tandang'} lawan {d.tim[a.lawan]}. {p.pos > 1 && <>Peluang {p.n} mencetak gol {a.pg}%, assist {a.pa}%{p.pos === 3 || p.pos === 2 ? `, clean sheet ${a.pcs}%` : ''}, poin kontribusi bertahan {a.pdc}%.</>}{p.pos === 1 && <>Peluang clean sheet {a.pcs}%.</>}</li>)}
      {!p.alasan.length && <li className="r">Tidak ada laga, atau hampir pasti tidak bermain.</li>}
      <li className="g">Peluang 10+ poin {bul(p.p10)}%.</li>
      <li className="r">Peluang 3 poin atau kurang {p.zonk}%. Peluang jadi starter {p.main}%.</li>
    </ul>
  );
}

function Kapten({ d, xi }: { d: Fpl; xi: Pemain[] }) {
  const u = urutLettura(xi), [a, b] = u, atas = xi.slice().sort((x, y) => y.ep - x.ep)[0];
  if (!a || !b) return null;
  const seri = xi.filter((p) => p.id !== a.id && praktisSeri(atas.ep, p.ep)).sort((x, y) => y.ep - x.ep);
  return (
    <div className="kap">
      <div className="kap-u"><Gambar src={fotoPemain(a)} w={110} h={140} /><div><h3>Kapten: {a.n}</h3><b>{des(a.ep)}</b> <span>poin harapan, {des(a.ep * 2)} setelah dikali dua</span></div></div>
      <div>
        <p>{seri.length ? <><b>Praktis seri</b> dengan {seri.map((p) => `${p.n} (${des2(p.ep)})`).join(', ')}, karena selisih di bawah {des(SERI)} poin tidak berarti. {a.n} ({des2(a.ep)}) dipilih karena peluang 10+ poinnya terbesar: {bul(a.p10)}%, sedangkan {seri.map((p) => `${p.n} ${bul(p.p10)}%`).join(', ')}.</> : <>Poin harapannya tertinggi, unggul {des2(a.ep - b.ep)} atas {b.n}. Sebagai kapten itu berarti tambahan {des(a.ep - b.ep)} poin.</>} Wakil: <b>{b.n}</b>.</p>
        <Alasan d={d} p={a} />
      </div>
      <div className="scroll"><table><thead><tr><th>Calon kapten</th><th className="n">Poin</th><th className="n">10+</th><th className="n">3 atau kurang</th></tr></thead><tbody>{u.slice(0, 5).map((p) => <tr key={p.id}><td><b>{p.n}</b> <small>{p.alasan.map((x) => `${x.lawan} ${x.kandang ? 'K' : 'T'}`).join(', ')}</small></td><td className="n">{des2(p.ep)}</td><td className="n">{bul(p.p10)}%</td><td className="n">{p.zonk}%</td></tr>)}</tbody></table></div>
    </div>
  );
}

function Susunan({ s, d }: { s: Skuad; d: Fpl }) {
  const { xi, cadangan, total } = xiTerbaik([...s.xi, ...s.cadangan]);
  const kap = urutLettura(xi);
  return (
    <><div className="g2 kiri">
      <div className="xi">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="#7ea3e4" strokeOpacity=".55" aria-hidden="true"><path vectorEffect="non-scaling-stroke" strokeWidth="2" d="M3 0h94v100H3zM25 0v15h50V0M25 100V86h50v14M3 50h94" /></svg>
        {[1, 2, 3, 4].map((q) => <div className="br" key={q}>{xi.filter((p) => p.pos === q).map((p) => <Orang key={p.id} d={d} p={p} kapten={p.id === kap[0]?.id} />)}</div>)}
        <div className="cad">{cadangan.map((p) => <Orang key={p.id} d={d} p={p} />)}</div>
      </div>
      <div>
        <h3>{s.nama}</h3>
        <ul className="l">
          <li><span>Peringkat dunia</span><span>{s.peringkat?.toLocaleString('id-ID') ?? '-'}</span></li>
          <li><span>Total poin</span><span>{s.total.toLocaleString('id-ID')}</span></li>
          <li><span>Poin GW{s.gw}</span><span>{s.poinGw}</span></li>
          <li><span>Nilai tim, termasuk sisa dana</span><span>£{des(s.nilai)} juta</span></li>
          <li><span>Sisa dana</span><span>£{des(s.bank)} juta</span></li>
          <li><span>Poin harapan XI ini, tanpa kapten</span><span>{des(total)}</span></li>
          {kap[0] && <li><span>Termasuk kapten</span><span>{des(total + kap[0].ep)}</span></li>}
        </ul>
        {[...xi, ...cadangan].some((p) => p.kabar) && <ul className="als">{[...xi, ...cadangan].filter((p) => p.kabar).map((p) => <li className="r" key={p.id}><b>{p.n}</b>: <span lang="en">{p.kabar}</span></li>)}</ul>}
      </div>
    </div>
    <Kapten d={d} xi={xi} /></>
  );
}

export default async function Lab({ searchParams }: { searchParams: Promise<{ tim?: string }> }) {
  const [{ tim }, simpan, atur] = await Promise.all([searchParams, ambilFplTersimpan(), ambilPengaturan()]);
  if (!simpan) return <Band><h1>Lab</h1><p>Data FPL belum diambil. Buka <Link href="/pengaturan">Pengaturan</Link>, lalu pilih Ambil data FPL.</p></Band>;
  const d = simpan.isi, id = tim && /^\d{1,9}$/.test(tim) && Number(tim) > 0 ? Number(tim) : atur.id_tim;
  let skuad: Skuad | null = null, galat = tim && id !== Number(tim) ? 'ID tim harus berupa angka.' : '';
  if (id && !galat) try { skuad = await ambilSkuad(id, d); } catch (e) { console.error('skuad', e); galat = 'Skuad tim ini gagal dibaca dari FPL. Cek ID timnya, atau coba lagi beberapa menit lagi.'; }
  const lima = d.gw ? [0, 1, 2, 3, 4, 5].map((x) => d.gw! + x).filter((x) => x <= 38) : [], jadwal = jadwalTermudah(d), gws = d.gw ? [0, 1, 2, 3, 4].map((x) => d.gw! + x).filter((x) => x <= 38) : [];
  return (
    <>
      <Poster stadion={d.gw ? klubDariFpl(d.laga.filter((l) => l.gw === d.gw && l.ko).sort((a, b) => a.ko!.localeCompare(b.ko!))[0]?.h ?? '') ?? 'arsenal' : 'arsenal'}>
        <div className="lab1" style={{ marginBottom: 22 }}><Logo lab /></div>
        {d.gw && d.deadline ? <><h1>GW{d.gw}: {sisa(d.deadline)}</h1><p style={{ marginTop: 16, fontSize: 18 }}>Deadline {lengkap(d.deadline)}</p></> : <h1>Musim sudah selesai</h1>}
        <small>Data FPL diperbarui {lalu(simpan.diperbarui)}.</small>
      </Poster>
      <Band id="skuad">
        <h2>Susunan terbaik dari skuad</h2>
        <p>Dipilih dari 15 pemain menurut proyeksi Lettura. Kalau selisih dua pemain di bawah 0,3 poin, yang dipilih adalah peluang 10+ poin terbesar. Transfer yang dibuat setelah deadline terakhir belum terlihat, karena FPL baru membukanya setelah deadline berikutnya.</p>
        <form className="ctl" action="/lab"><input name="tim" inputMode="numeric" pattern="[0-9]+" defaultValue={id ?? ''} placeholder="Contoh: 1234567" aria-label="ID tim FPL" required /><button type="submit">Tampilkan</button></form>
        {galat && <p className="pesan" role="alert">{galat}</p>}
        {skuad && <Susunan s={skuad} d={d} />}
        {!id && !galat && <p className="mut">ID tim ada di alamat halaman Points di situs FPL: /entry/<b>ID</b>/event/…</p>}
      </Band>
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
        <p>Kekuatan serang dan bertahan tiap tim dihitung dari xG dan gol musim ini, lalu gol tiap laga diacak dan dibagikan ke pemain menurut xG dan xA-nya. Menit main, clean sheet, penyelamatan, kontribusi bertahan, kartu, dan bonus ikut dihitung. Kabar cedera dibaca dari FPL.</p>
        <p>Diuji pada GW11–16 musim 2026/27 dengan data sebelum tiap pekan: kapten pilihannya rata-rata mendapat 6,8 poin sebelum dikali dua, dibanding 6,0 kalau memilih rata-rata musim tertinggi dan 2,7 kalau memilih rata-rata empat pekan terakhir. Itu baru enam pekan, jadi keberuntungan masih besar pengaruhnya.</p>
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
