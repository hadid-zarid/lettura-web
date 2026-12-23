import type { Metadata } from 'next';
import Link from 'next/link';
import { Gambar } from '@/komponen/gambar';
import { Logo } from '@/komponen/logo';
import { Band, Lambang, Poster } from '@/komponen/ui';
import { ambilFplTersimpan, ambilPengaturan } from '@/lib/data';
import { ambilSkuad, fotoPemain, jadwalTermudah, jersey, POSISI, xiTerbaik, type Fpl, type Pemain, type Skuad } from '@/lib/fpl';
import { klubDariFpl } from '@/lib/klub';
import { des, lalu, lengkap, sisa } from '@/lib/waktu';

export const metadata: Metadata = { title: 'Lab' };
export const dynamic = 'force-dynamic';

const Kondisi = ({ p }: { p: Pemain }) => (p.kabar ? <span className={`t ${p.peluang === 0 || 'iusn'.includes(p.status) ? 'r' : 'w2'}`} title={p.kabar}>{p.peluang == null ? 'dicek' : `${p.peluang}%`}</span> : null);

function Orang({ d, p, kapten }: { d: Fpl; p: Pemain; kapten?: boolean }) {
  return <div className="org">{kapten && <b className="kptn" title="Kapten">K</b>}<Gambar src={jersey(d, p)} w={66} h={87} /><span>{p.n}</span><i>{des(p.ep)}</i></div>;
}

function Susunan({ s, d }: { s: Skuad; d: Fpl }) {
  const { xi, cadangan, total } = xiTerbaik([...s.xi, ...s.cadangan]);
  const kap = xi.slice().sort((a, b) => b.ep - a.ep);
  return (
    <div className="g2 kiri">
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
        </ul>
        {kap.length > 1 && <p>Kapten: <b>{kap[0].n}</b>, karena poin harapannya tertinggi ({des(kap[0].ep)}). Berikutnya {kap[1].n} ({des(kap[1].ep)}).{kap[0].ep === kap[1].ep && ' Keduanya seri, dan peluang 10+ poin belum dihitung di versi ini.'}</p>}
        {[...xi, ...cadangan].some((p) => p.kabar) && <ul className="als">{[...xi, ...cadangan].filter((p) => p.kabar).map((p) => <li className="r" key={p.id}><b>{p.n}</b>: <span lang="en">{p.kabar}</span></li>)}</ul>}
      </div>
    </div>
  );
}

export default async function Lab({ searchParams }: { searchParams: Promise<{ tim?: string }> }) {
  const [{ tim }, simpan, atur] = await Promise.all([searchParams, ambilFplTersimpan(), ambilPengaturan()]);
  if (!simpan) return <Band><h1>Lab</h1><p>Data FPL belum diambil. Buka <Link href="/pengaturan">Pengaturan</Link>, lalu pilih Ambil data FPL.</p></Band>;
  const d = simpan.isi, id = tim && /^\d{1,9}$/.test(tim) && Number(tim) > 0 ? Number(tim) : atur.id_tim;
  let skuad: Skuad | null = null, galat = tim && id !== Number(tim) ? 'ID tim harus berupa angka.' : '';
  if (id && !galat) try { skuad = await ambilSkuad(id, d); } catch (e) { console.error('skuad', e); galat = 'Skuad tim ini gagal dibaca dari FPL. Cek ID timnya, atau coba lagi beberapa menit lagi.'; }
  const jadwal = jadwalTermudah(d), gws = d.gw ? [0, 1, 2, 3, 4].map((x) => d.gw! + x).filter((x) => x <= 38) : [];
  return (
    <>
      <Poster stadion={d.gw ? klubDariFpl(d.laga.filter((l) => l.gw === d.gw && l.ko).sort((a, b) => a.ko!.localeCompare(b.ko!))[0]?.h ?? '') ?? 'arsenal' : 'arsenal'}>
        <div className="lab1" style={{ marginBottom: 22 }}><Logo lab /></div>
        {d.gw && d.deadline ? <><h1>GW{d.gw}: {sisa(d.deadline)}</h1><p style={{ marginTop: 16, fontSize: 18 }}>Deadline {lengkap(d.deadline)}</p></> : <h1>Musim sudah selesai</h1>}
        <small>Data FPL diperbarui {lalu(simpan.diperbarui)}.</small>
      </Poster>
      <Band id="skuad">
        <h2>Susunan terbaik dari skuad</h2>
        <p>Dipilih dari 15 pemain menurut poin harapan FPL. Transfer yang dibuat setelah deadline terakhir belum terlihat, karena FPL baru membukanya setelah deadline berikutnya.</p>
        <form className="ctl" action="/lab"><input name="tim" inputMode="numeric" pattern="[0-9]+" defaultValue={id ?? ''} placeholder="Contoh: 1234567" aria-label="ID tim FPL" required /><button type="submit">Tampilkan</button></form>
        {galat && <p className="pesan" role="alert">{galat}</p>}
        {skuad && <Susunan s={skuad} d={d} />}
        {!id && !galat && <p className="mut">ID tim ada di alamat halaman Points di situs FPL: /entry/<b>ID</b>/event/…</p>}
      </Band>
      <Band id="teratas">
        <h2>Pemain teratas per posisi</h2>
        <p>Angka besarnya adalah poin harapan dari FPL untuk GW berikutnya, bukan proyeksi Lettura. Angka FPL sangat mengikuti form, jadi pemain yang baru meledak sering terlihat terlalu bagus.</p>
        <div className="tops">
          {[1, 2, 3, 4].map((q) => { const [u, ...lain] = d.pemain.filter((p) => p.pos === q).sort((a, b) => b.ep - a.ep || b.poin - a.poin).slice(0, 7); return u && (
            <div key={q}><h3>{POSISI[q]}</h3>
              <div className="top1"><div><b>{des(u.ep)}</b><strong>{u.n}</strong> <Kondisi p={u} /><br /><small>{d.tim[u.t]}, £{des(u.harga)} juta, dimiliki {des(u.milik)}%</small></div><Gambar src={fotoPemain(u)} w={110} h={140} /></div>
              <ul>{lain.map((p) => <li className="tp" key={p.id}><Gambar src={jersey(d, p)} w={30} h={40} ganti={<span />} /><span><strong>{p.n}</strong> <Kondisi p={p} /><small>{p.t}, £{des(p.harga)} juta, dimiliki {des(p.milik)}%</small></span><b>{des(p.ep)}</b></li>)}</ul></div>
          ); })}
        </div>
      </Band>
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
