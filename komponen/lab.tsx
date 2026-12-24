import type { ReactNode } from 'react';
import { TAHAP } from '@/lib/baca';
import { fotoPemain, jersey, POSISI, type Fpl, type Pemain, type Skuad } from '@/lib/fpl';
import { ambangKartu, kabarId } from '@/lib/kabar';
import type { Rumor } from '@/lib/radar';
import { SERI, SUMBER_POIN } from '@/lib/proyeksi';
import { BATAS_HIT, jumlahXp, LAMA_GW, NAMA_CHIP, NILAI_SIMPAN, type Aset, type Jalur, type Saran, type Vonis } from '@/lib/saran';
import { SOLIO, SOLIO_GW, TZOLAKIS } from '@/lib/solio';
import type { Teratas } from '@/lib/teratas';
import { des, des2, lalu } from '@/lib/waktu';
import { Gambar } from './gambar';
import { GrafikPeringkat } from './grafik';
import { Band } from './ui';

const bul = (x: number) => Math.round(x), angka = (n: number) => n.toLocaleString('id-ID');
const ribu = (n: number) => (n >= 1e6 ? `${des(n / 1e6, n % 1e6 ? 1 : 0)} juta` : n >= 1000 ? `${angka(bul(n / 1000))} ribu` : String(n));
const tanda = (x: number, n = 1) => (x > 0 ? '+' : x < 0 ? '−' : '') + des(Math.abs(x), n);
const nama = (a: Pemain[]) => a.map((p) => p.n).join(', ');
const Li = ({ c, children }: { c?: 'g' | 'r'; children: ReactNode }) => <li className={c}>{children}</li>;
export const Kondisi = ({ p }: { p: Pemain }) => (p.kabar ? <span className={`t ${p.peluang === 0 || 'iusn'.includes(p.status) ? 'r' : 'w2'}`} title={kabarId(p.kabar)}>{p.peluang == null ? 'dicek' : `${p.peluang}%`}</span> : null);
const Daftar = ({ a, f, kosong = 'Tidak ada.' }: { a: Pemain[]; f: (p: Pemain) => ReactNode; kosong?: string }) => (a.length ? <ul className="l">{a.map((p) => <li key={p.id}><span>{p.n} <small>{p.t}</small></span><span>{f(p)}</span></li>)}</ul> : <p className="mut">{kosong}</p>);

function Orang({ d, p, kapten }: { d: Fpl; p: Pemain; kapten?: boolean }) {
  return <div className="org">{kapten && <b className="kptn" title="Kapten">K</b>}<Gambar src={jersey(d, p)} w={66} h={87} /><span>{p.n}</span><i>{des(p.ep)}</i></div>;
}
export function Lapangan({ d, xi, cadangan, kapten }: { d: Fpl; xi: Pemain[]; cadangan: Pemain[]; kapten?: number }) {
  return (
    <div className="xi">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="#7ea3e4" strokeOpacity=".55" aria-hidden="true"><path vectorEffect="non-scaling-stroke" strokeWidth="2" d="M3 0h94v100H3zM25 0v15h50V0M25 100V86h50v14M3 50h94" /></svg>
      {[1, 2, 3, 4].map((q) => <div className="br" key={q}>{xi.filter((p) => p.pos === q).map((p) => <Orang key={p.id} d={d} p={p} kapten={p.id === kapten} />)}</div>)}
      <div className="cad">{cadangan.map((p) => <Orang key={p.id} d={d} p={p} />)}</div>
    </div>
  );
}

/* ---------- Keputusan ---------- */
const KOLOM: Record<string, 'tc' | 'bb' | 'fh'> = { '3xc': 'tc', bboost: 'bb', freehit: 'fh' };
const Kartu = ({ k, v, children }: { k: string; v: string; children: ReactNode }) => <div className="kartu"><span className="mut">{k}</span><div className="v">{v}</div><ul>{children}</ul></div>;

export function Keputusan({ d, s, q, J, T, harapan }: { d: Fpl; s: Skuad; q: Saran; J: Jalur | null; T: Teratas | null; harapan: number | null }) {
  const { chip, gerak, nanti, freehit: fh, wildcard: wc } = q, [k0, k1] = q.kapten, urut = Object.keys(chip.rencana).sort((a, b) => chip.rencana[a] - chip.rencana[b]), hangus = chip.tersisa.length ? Math.min(...chip.tersisa.map((c) => c.sampai)) : null;
  const w = k0?.alasan[0], punya = (p: Pemain) => T?.punya[p.id] ?? 0, xi = new Set(q.xi.map((p) => p.id)), P = new Map(d.pemain.map((p) => [p.id, p]));
  const bahaya = T ? Object.entries(T.punya).sort((a, b) => b[1] - a[1]).slice(0, 14).filter(([id]) => !xi.has(+id)).slice(0, 4).flatMap(([id, x]) => (P.has(+id) ? [{ p: P.get(+id)!, x }] : [])) : [];
  const beda = q.xi.filter((p) => punya(p) < 25).sort((a, b) => b.ep - a.ep).slice(0, 3), dekat = J?.baris.find((b) => b.kurang > 0), selisih = harapan == null ? 0 : q.rencana - harapan;
  const lain = q.tunggal.filter((g) => g !== gerak && g.untung >= NILAI_SIMPAN).slice(0, 2), utama = fh ? nanti : gerak, panjang = fh ? LAMA_GW - 1 : LAMA_GW, xp = (p: Pemain) => p.xp.slice(LAMA_GW - panjang, LAMA_GW).reduce((a, x) => a + x, 0);
  return (
    <Band id="keputusan">
      <h2>Empat keputusan, lengkap dengan alasannya</h2>
      <div className="put" style={{ marginTop: 20 }}>
        <Kartu k="Chip" v={chip.kini ? `Pakai ${NAMA_CHIP[chip.kini]}` : chip.tersisa.length ? 'Simpan dulu' : 'Tidak ada chip tersisa'}>
          {urut.map((c) => { const b = chip.baris.map((x) => ({ gw: x.gw, x: x[KOLOM[c]] ?? 0 })).sort((x, y) => y.x - x.x), pas = b.find((x) => x.gw === chip.rencana[c])!, lainnya = b.find((x) => x.gw !== pas.gw && x.gw <= (chip.tersisa.find((y) => y.nama === c)?.sampai ?? 38)); return <Li key={c}><b>{NAMA_CHIP[c]} di GW{pas.gw}</b>: bernilai {des(pas.x)} poin{lainnya && <>, dibanding {des(lainnya.x)} di GW{lainnya.gw}{Math.abs(pas.x - lainnya.x) < 0.7 && '. Selisihnya tipis, jadi boleh digeser kalau ada kabar cedera besar'}</>}.</Li>; })}
          {fh && <Li c="g">Skuad Free Hit diperkirakan {des(fh.nilai)} poin, tim Anda dengan transfer terbaik {des(q.harapan)}. Skuad lama kembali utuh pekan berikutnya.</Li>}
          {wc && <Li c={wc.kini ? 'g' : undefined}>{wc.kini ? <><b>Wildcard sekarang</b>: skuad baru menambah {des(wc.untung)} poin dalam {LAMA_GW} GW dibanding skuad ini dengan transfer biasa.</> : <>Wildcard ditahan: skuad baru hanya menambah {des(wc.untung)} poin dalam {LAMA_GW} GW, padahal baru layak mulai {wc.perlu}.</>}</Li>}
          {chip.tahan.map((c) => <Li key={c}>{NAMA_CHIP[c]} ditahan: enam pekan ke depan belum ada yang nilainya cukup tinggi.</Li>)}
          {hangus && <Li c="r">Chip ini hangus setelah GW{hangus}, dan hanya satu chip per pekan.</Li>}
        </Kartu>
        {k0 && k1 && <Kartu k="Kapten" v={k0.n}>
          {q.seri.length ? <Li><b>Praktis seri</b> antara {q.seri.map((p) => `${p.n} (${des2(p.ep)})`).join(', ')}. Yang dipilih punya peluang 10+ poin terbesar: {bul(k0.p10)}%.</Li> : <Li>Poin harapan tertinggi: {des2(k0.ep)}, unggul {des2(k0.ep - k1.ep)} atas {k1.n}. Karena dikali dua, itu tambahan {des(k0.ep - k1.ep)} poin.</Li>}
          {w && <Li>Timnya diperkirakan mencetak {des(w.gol)} gol {w.kandang ? 'di kandang' : 'tandang'} lawan {d.tim[w.lawan]}. Peluang ia mencetak gol {w.pg}%, assist {w.pa}%.</Li>}
          <Li c="g">Peluang 10+ poin {bul(k0.p10)}%. Pilihan kedua: {k1.n} {bul(k1.p10)}%.</Li>
          <Li c="r">Peluang hanya 3 poin atau kurang: {k0.zonk}%. Kapten terbaik pun sering zonk.</Li>
          {T && (T.kapten[k0.id] ?? 0) >= 1 && <Li>{des(T.kapten[k0.id])}% dari 1.000 manajer teratas menjadikannya kapten di GW{T.gw}.</Li>}
        </Kartu>}
        <Kartu k="Transfer" v={chip.kini === 'wildcard' ? 'Ganti seluruh skuad' : utama ? utama.keluar.map((o, i) => `${o.n} ke ${utama.masuk[i].n}`).join(', ') : 'Simpan transfernya'}>
          {chip.kini === 'wildcard' ? <Li c="g">Wildcard membuat semua transfer gratis. Skuad barunya ada di bawah.</Li> : utama ? <>
            {fh && <Li c="r"><b>Jangan dilakukan sekarang.</b> Free Hit mengganti seluruh skuad pekan ini, jadi lakukan transfernya setelah deadline GW{d.gw} lewat, untuk GW{(d.gw ?? 0) + 1}.</Li>}
            <Li c="g">Tambahan {des(utama.untung - (fh ? 0 : q.hit))} poin dalam {panjang} GW{fh ? ' sesudah Free Hit' : ''}, {!fh && q.hit ? `setelah hit −${q.hit}` : 'tanpa hit'}. Itu melewati nilai menyimpan transfer ({des(NILAI_SIMPAN)} poin).</Li>
            <Li>{utama.masuk.map((p, i) => `${p.n} ${des(xp(p))} lawan ${utama.keluar[i].n} ${des(xp(utama.keluar[i]))}`).join('; ')} poin dalam {panjang} GW.</Li>
          </> : <Li>Tidak ada transfer yang untungnya melebihi nilai menyimpannya ({des(NILAI_SIMPAN)} poin).</Li>}
          {lain.length > 0 && !fh && chip.kini !== 'wildcard' && <Li>Pilihan lain: {lain.map((g) => `${nama(g.keluar)} ke ${nama(g.masuk)} (+${des(g.untung)})`).join(', ')}.</Li>}
          <Li>Transfer gratis: {s.ft}, bank £{des(s.bank)} juta. Hit −4 baru layak kalau untungnya lebih dari {BATAS_HIT} poin.</Li>
        </Kartu>
        <Kartu k="Peringkat dunia" v={harapan == null ? `${des(q.rencana)} poin` : `${des(q.rencana)} vs ${des(harapan)}`}>
          {harapan == null ? <Li>Itu poin harapan rencana ini untuk GW{d.gw}. Data 1.000 manajer teratas belum terkumpul, jadi belum ada pembandingnya.</Li> : <Li c={selisih >= 0 ? 'g' : 'r'}>Rencana ini {des(Math.abs(selisih))} poin di {selisih >= 0 ? 'atas' : 'bawah'} perkiraan rata-rata 1.000 manajer teratas, kalau mereka tidak melakukan transfer.</Li>}
          {bahaya.length > 0 && <Li c="r">Banyak dimiliki mereka tetapi tidak ada di susunan ini, jadi menyakitkan kalau meledak: {bahaya.map(({ p, x }) => `${p.n} (${des(x)}%)`).join(', ')}.</Li>}
          {T && beda.length > 0 && <Li c="g">Pembeda terkuat di susunan ini: {beda.map((p) => `${p.n} (${des(p.ep)})`).join(', ')}.</Li>}
          {dekat && J && <Li>Garis {ribu(dekat.r)} besar masih {dekat.kurang} poin di depan, dengan {J.sisa} pekan tersisa.</Li>}
        </Kartu>
      </div>
      {chip.baris.length > 0 && chip.tersisa.some((c) => c.nama !== 'wildcard') && <div className="jarak">
        <h3>Nilai chip tiap pekan</h3>
        <p className="mut">Triple Captain: tambahan poin kapten. Bench Boost: jumlah poin bangku cadangan. Free Hit: selisih skuad terbaik dalam dana Anda dengan skuad Anda. Yang kuning adalah rencananya.</p>
        <div className="scroll"><table className="odd"><thead><tr><th>Pekan</th>{chip.tersisa.filter((c) => c.nama !== 'wildcard').map((c) => <th className="n" key={c.nama}>{NAMA_CHIP[c.nama]}</th>)}</tr></thead>
          <tbody>{chip.baris.filter((b) => b.gw <= Math.max(...chip.tersisa.map((c) => c.sampai))).map((b) => <tr key={b.gw}><td><b>GW{b.gw}</b></td>{chip.tersisa.filter((c) => c.nama !== 'wildcard').map((c) => { const x = b[KOLOM[c.nama]]; return <td key={c.nama} className={`n${chip.rencana[c.nama] === b.gw ? ' hl' : ''}`}>{x == null || b.gw > c.sampai ? '-' : des(x)}{c.nama === '3xc' && <>{' '}<small>{b.kapten}</small></>}</td>; })}</tr>)}</tbody></table></div>
      </div>}
    </Band>
  );
}

/* ---------- Jalan ke target ---------- */
export function JalanKeTarget({ d, J, q }: { d: Fpl; J: Jalur; q: Saran | null }) {
  const T0 = J.baris.at(-1)!, L = J.seri.at(-1)!, lj = J.laju.indexOf([...J.laju].sort((a, b) => Math.abs(a - J.mu) - Math.abs(b - J.mu))[0]), pr = (p: number) => (p < 1 ? '<1%' : p > 99 ? '>99%' : `${bul(p)}%`), dekat = J.baris.find((b) => b.kurang > 0), bisa = J.baris.filter((b) => b.peluang[lj] >= 50).at(-1);
  const baru = d.chip.filter((c) => c.mulai > (d.gw ?? 39)), ada = new Set<number>(), pembeda = (q?.tunggal ?? []).filter((g) => g.masuk[0].milik < 10 && g.untung > 0 && !ada.has(g.masuk[0].id) && ada.add(g.masuk[0].id)).slice(0, 6);
  return (
    <Band lap id="jalan">
      <h2>{T0.kurang > 0 ? `Garis ${ribu(J.target)} besar: ${T0.kurang} poin lagi, ${J.sisa} pekan tersisa` : `Anda sudah di dalam ${ribu(J.target)} besar`}</h2>
      <div className="g2" style={{ marginTop: 20 }}>
        <GrafikPeringkat isi={J.seri} target={J.target} garis={[5e6, 1e6, 5e5, J.target].map((r) => ({ r, nama: ribu(r) }))} />
        <ul className="als bsr">
          <Li>Peringkat Anda {angka(L.peringkat)}{d.manajer ? ` dari ${angka(d.manajer)} manajer` : ''}, dengan {angka(L.total)} poin.</Li>
          <Li>Anda rata-rata <b>{tanda(J.mu)} poin per pekan</b> dibanding rata-rata dunia. Manajer di garis {ribu(J.target)} rata-rata {tanda(J.target1)}.</Li>
          <Li>{bisa ? `Dengan laju Anda sekarang, ${ribu(bisa.r)} besar bisa tercapai.` : `Dengan laju sekarang, ${ribu(J.baris[0].r)} besar pun kemungkinan besar belum tercapai. Yang dibutuhkan lonjakan, bukan cuma konsisten.`}</Li>
          {dekat && <Li>Target terdekat: <b>{ribu(dekat.r)} besar</b>, kurang {dekat.kurang} poin. Kalau Anda bisa rata-rata +9 per pekan, peluangnya {pr(dekat.peluang[2])}.</Li>}
          {baru.length > 0 && <Li c="g">Senjata terbesar: satu set chip baru di GW{Math.min(...baru.map((c) => c.mulai))} ({baru.map((c) => NAMA_CHIP[c.nama] ?? c.nama).join(', ')}). Biasanya paling berharga di pekan dengan laga ganda.</Li>}
        </ul>
      </div>
      <h3 className="jarak">Peluang finis di tiap garis</h3>
      <p className="mut">Baris: berapa poin per pekan Anda di atas rata-rata dunia sampai GW38. Peluangnya memakai naik-turun poin Anda sendiri musim ini (sekitar {bul(J.sd)} poin per pekan). Garis akhir musimnya taksiran, karena garis itu ikut naik.</p>
      <div className="scroll"><table className="odd"><thead><tr><th>Laju per pekan</th>{J.baris.map((r) => <th className="n" key={r.r}>{ribu(r.r)}</th>)}</tr></thead>
        <tbody>{J.laju.map((m, i) => <tr key={m}><td><b>+{m}</b>{i === lj && <>{' '}<small>terdekat dengan laju Anda</small></>}</td>{J.baris.map((r) => { const a = r.peluang[i] / 100; return <td key={r.r} className="n" style={{ background: `rgba(255,221,51,${a.toFixed(2)})`, color: a > 0.36 ? '#17100f' : undefined }}>{pr(r.peluang[i])}</td>; })}</tr>)}</tbody></table></div>
      {pembeda.length > 0 && <><h3 className="jarak">Pembeda yang masuk akal</h3>
        <p className="mut">Untuk menyalip, Anda butuh pemain yang jarang dimiliki. Yang muncul di sini hanya yang juga menambah poin harapan skuad Anda dalam {LAMA_GW} GW.</p>
        <div className="scroll"><table className="stack"><thead><tr><th>Pemain</th><th className="n">Harga</th><th className="n">Dimiliki</th><th className="n">Peluang 10+</th><th className="n">Tambahan {LAMA_GW} GW</th><th>Menggantikan</th></tr></thead>
          <tbody>{pembeda.map(({ masuk: [p], keluar: [o], untung }) => <tr key={p.id}><td><b>{p.n}</b> <small>{p.t}</small></td><td className="n" data-l="Harga">£{des(p.harga)}</td><td className="n" data-l="Dimiliki">{des(p.milik)}%</td><td className="n" data-l="Peluang 10+">{bul(p.p10)}%</td><td className="n" data-l={`Tambahan ${LAMA_GW} GW`}><b>+{des(untung)}</b></td><td data-l="Menggantikan">{o.n}</td></tr>)}</tbody></table></div></>}
    </Band>
  );
}

/* ---------- Kapten ---------- */
const Batang = ({ v, m, w }: { v: number; m: number; w: string }) => <div style={{ display: 'flex', alignItems: 'center', gap: 7, justifyContent: 'flex-end' }}><b>{bul(v)}%</b><i style={{ flex: 'none', height: 12, borderRadius: '0 3px 3px 0', background: `var(--${w})`, width: Math.round((v / m) * 70) }} /></div>;
export function Kapten({ d, a, milik }: { d: Fpl; a: Pemain[]; milik: boolean }) {
  const c = a.slice(0, 6), mh = Math.max(1, ...c.map((p) => p.p10));
  if (!c[0]) return null;
  return (
    <Band id="kapten">
      <h2>Kapten: rata-rata, ledakan, dan zonk</h2>
      <p>{milik ? '' : 'Belum ada tim yang ditampilkan, jadi ini pilihan dari semua pemain. '}Aturannya: poin harapan tertinggi menang. Kalau selisihnya di bawah {des(SERI)} poin, itu praktis seri, dan yang dipilih adalah peluang 10+ poin terbesar.</p>
      <div className="kap" style={{ marginTop: 20, gridTemplateColumns: 'minmax(0,1fr)' }}>
        <div className="kap-u" style={{ width: 'min(100%,420px)' }}><Gambar src={fotoPemain(c[0])} w={110} h={140} /><div><h3>Kapten: {c[0].n}</h3><b>{des(c[0].ep)}</b> <span>poin harapan, {des(c[0].ep * 2)} setelah dikali dua{c[1] && `. Wakil: ${c[1].n}`}</span></div></div>
        <div className="scroll"><table className="stack"><thead><tr><th>Pemain</th><th>Lawan</th><th className="n">Poin harapan</th><th className="n">Gol</th><th className="n">Assist</th><th className="n">Clean sheet</th><th className="n">10+ poin</th><th className="n">3 poin atau kurang</th></tr></thead>
          <tbody>{c.map((p, i) => { const w = p.alasan[0]; return <tr key={p.id} className={i ? undefined : 'new'}><td><b>{p.n}</b> <small>{p.t}</small> <Kondisi p={p} /></td><td data-l="Lawan">{p.alasan.map((x) => `${d.tim[x.lawan]} ${x.kandang ? 'kandang' : 'tandang'}`).join(', ') || '-'}</td><td className="n" data-l="Poin harapan"><b>{des2(p.ep)}</b></td><td className="n" data-l="Gol">{w?.pg ?? '-'}%</td><td className="n" data-l="Assist">{w?.pa ?? '-'}%</td><td className="n" data-l="Clean sheet">{p.pos <= 3 ? `${w?.pcs ?? '-'}%` : '-'}</td><td className="n" data-l="10+ poin"><Batang v={p.p10} m={mh} w="baik" /></td><td className="n" data-l="3 atau kurang"><Batang v={p.zonk} m={100} w="buruk" /></td></tr>; })}</tbody></table></div>
      </div>
    </Band>
  );
}

/* ---------- Aset mentereng ---------- */
const VONIS: Record<Vonis, [string, string]> = { beli: ['Beli', 'g'], jual: ['Jual', 'r'], tahan: ['Tahan', 'g'], pantau: ['Pantau', 'w2'], mahal: ['Belum terjangkau', 'w2'], jangan: ['Jangan', 'r'] };
const Vonisnya = ({ v }: { v: Vonis }) => <span className={`t ${VONIS[v][1]}`}>{VONIS[v][0]}</span>;
export const Batangan = ({ v }: { v: (number | null)[] }) => { const mx = Math.max(12, ...v.map((x) => x ?? 0)); return <div className="btg">{v.map((x, i) => <span key={i} className={x == null ? 'no' : x <= 3 ? 'lo' : x >= 10 ? 'hi' : undefined} title={x == null ? 'tidak main' : `${x} poin`}>{x ?? '–'}{x != null && <i style={{ height: Math.max(3, Math.round((Math.max(0, x) / mx) * 62)) }} />}</span>)}</div>; };
function KartuAset({ d, a }: { d: Fpl; a: Aset }) {
  const { p, tanda: t, untung: u, dengan } = a, depan = (d.golTim[p.t] ?? []).slice(0, LAMA_GW).filter((x) => x >= 0), rata = depan.length ? depan.reduce((s, x) => s + x, 0) / depan.length : 0, lama = d.golLalu[p.t] ?? 0;
  const jad = d.laga.filter((l) => l.gw != null && d.gw != null && l.gw >= d.gw && l.gw < d.gw + LAMA_GW && (l.h === p.t || l.a === p.t)).sort((x, y) => x.gw! - y.gw!);
  return (
    <article className="kartu">
      <div className="kp"><Gambar src={fotoPemain(p)} w={52} h={66} /><div><h3>{p.n}</h3><small>{POSISI[p.pos]} {p.t}, £{des(p.harga)} juta{a.punya && ', di skuad Anda'}</small></div>{a.vonis ? <Vonisnya v={a.vonis} /> : null}</div>
      <Batangan v={p.akhir} />
      <small style={{ marginTop: -6 }}>Poin 6 laga terakhir klubnya{p.masuk > 2e4 && `. ${ribu(p.masuk)} manajer membelinya pekan ini`}</small>
      <div className="pel"><div><b>{des(jumlahXp(p))}</b><span>poin harapan {LAMA_GW} GW</span></div><div><b>{bul(p.p10)}%</b><span>peluang 10+ di GW{d.gw}</span></div><div><b>{p.zonk}%</b><span>peluang zonk (3 atau kurang)</span></div></div>
      <ul className="als">
        {p.pos > 1 && (t.has('untung') ? <Li c="r"><b>Poinnya melampaui peluangnya.</b> {p.gi6} gol dan assist dari peluang senilai {des(p.xgi6)}. Sekitar {bul(p.luck)} dari {a.poin6} poinnya datang dari penyelesaian di atas rata-rata, dan itu jarang bertahan.</Li> : t.has('sial') ? <Li c="g"><b>Justru belum beruntung.</b> {p.gi6} gol dan assist dari peluang senilai {des(p.xgi6)}.</Li> : p.xgi6 >= 1 && <Li>Poinnya wajar: {p.gi6} gol dan assist dari peluang senilai {des(p.xgi6)}.</Li>)}
        {t.has('satu') && <Li c="r">{a.terbesar} dari {a.poin6} poin terakhirnya datang dari satu laga.</Li>}
        {t.has('cedera') && <Li c="r">Kabar FPL: {p.kabar ? kabarId(p.kabar) : 'kondisinya diragukan'}.</Li>}
        {t.has('menit') ? <Li c="r">Belum tentu starter: peluangnya {p.main}%.</Li> : t.has('inti') && <Li c="g">Hampir selalu starter{p.penalti && ' dan penendang penalti utama'}.</Li>}
        {t.has('berat') ? <Li c="r">Jadwal mengeras: timnya diperkirakan turun dari {des(lama)} ke {des(rata)} gol per laga.</Li> : t.has('ringan') && <Li c="g">Jadwal melunak: timnya diperkirakan naik dari {des(lama)} ke {des(rata)} gol per laga.</Li>}
        {a.vonis && (a.punya ? <Li c={a.vonis === 'jual' ? 'r' : 'g'}>{u == null || !dengan ? 'Tidak ada pengganti yang terjangkau.' : u > 0 ? `Menggantinya dengan ${dengan.n} menambah ${des(u)} poin dalam ${LAMA_GW} GW${a.vonis === 'jual' ? '.' : ', terlalu kecil untuk dikejar.'}` : `Pengganti terbaik yang terjangkau (${dengan.n}) tidak menambah poin dalam ${LAMA_GW} GW, jadi tidak ada alasan menjualnya.`}</Li>
          : a.kurang > 0 ? <Li c="r">Dana Anda kurang £{des(a.kurang)} juta, bahkan kalau pemain termahal di posisinya dijual.</Li>
          : a.penuh ? <Li c="r">Anda sudah punya 3 pemain dari klubnya.</Li>
          : u != null && dengan && <Li c={u >= NILAI_SIMPAN ? 'g' : 'r'}>Kalau menggantikan {dengan.n}, skuad Anda {u >= 0 ? 'bertambah' : 'berkurang'} {des(Math.abs(u))} poin dalam {LAMA_GW} GW{u < NILAI_SIMPAN ? ', di bawah nilai menyimpan transfer.' : '.'}</Li>)}
      </ul>
      <small>{jad.map((l) => `${l.h === p.t ? l.a : l.h} ${l.h === p.t ? 'K' : 'T'}`).join(', ')}</small>
    </article>
  );
}
export function AsetMentereng({ d, a }: { d: Fpl; a: Aset[] }) {
  const s = d.studi, sehat = d.pemain.filter((p) => p.status === 'a' && p.menit > 300);
  return (
    <Band id="aset">
      <h2>Aset mentereng: beli atau jebakan?</h2>
      {s && <p style={{ fontSize: 18 }}>Musim ini ada {s.n} kejadian seorang pemain mencetak 12+ poin. Di laga berikutnya mereka rata-rata hanya dapat <b>{des(s.lanjut)} poin</b>, dan <b>{s.zonk}%</b> di antaranya zonk (3 poin atau kurang). Yang meledak lagi hanya {s.ledak}%.</p>}
      <div className="aset" style={{ marginTop: 20 }}>{a.map((x) => <KartuAset key={x.p.id} d={d} a={x} />)}</div>
      <div className="g3 jarak">
        <div><h3>Panas tapi rawan</h3><p className="mut">Form tinggi, poin harapan jauh lebih rendah.</p><Daftar a={sehat.filter((p) => p.form >= 5).sort((x, y) => y.form - y.ep - (x.form - x.ep)).slice(0, 6)} f={(p) => `${des(p.form)} ke ${des(p.ep)}`} /></div>
        <div><h3>Dingin tapi menjanjikan</h3><p className="mut">Form rendah, poin harapan bagus.</p><Daftar a={sehat.filter((p) => p.form <= 3.5 && p.ep >= 3.8).sort((x, y) => y.ep - y.form - (x.ep - x.form)).slice(0, 6)} f={(p) => `${des(p.form)} ke ${des(p.ep)}`} /></div>
        <div><h3>Rawan menit</h3><p className="mut">Populer, tetapi belum tentu starter.</p><Daftar a={d.pemain.filter((p) => p.milik >= 5 && p.status === 'a' && p.main < 75).sort((x, y) => y.milik - x.milik).slice(0, 6)} f={(p) => `starter ${p.main}%`} /></div>
      </div>
    </Band>
  );
}

/* ---------- 1.000 teratas ---------- */
export function SeribuTeratas({ d, T, skuad }: { d: Fpl; T: Teratas; skuad: Pemain[] | null }) {
  const P = new Map(d.pemain.map((p) => [p.id, p])), urut = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).flatMap(([id]) => (P.has(+id) ? [P.get(+id)!] : [])), punya = urut(T.punya), milik = new Set(skuad?.map((p) => p.id)), x = (p: Pemain) => T.punya[p.id] ?? 0;
  return (
    <Band lap id="seribu">
      <h2>Belajar dari 1.000 manajer teratas dunia</h2>
      <p className="mut">Skuad, kapten, dan chip mereka di GW{T.gw}. Poin terendah di 1.000 besar: {angka(T.poinMin)}.{T.n < 1000 && ` Yang terbaca ${T.n} manajer.`}</p>
      <div className="g3" style={{ marginTop: 18 }}>
        <div><h3>Kapten mereka</h3><Daftar a={urut(T.kapten).slice(0, 5)} f={(p) => `${des(T.kapten[p.id])}%`} /></div>
        <div><h3>Mereka jarang mengambil hit</h3><p><b className="nil">{des(T.tanpaHit)}%</b> tidak pernah mengambil hit musim ini. Rata-rata {des2(T.hitRata)} hit per manajer sejak GW1.</p></div>
        <div><h3>Chip yang masih disimpan</h3><ul className="l">{Object.entries(T.sisa).map(([c, n]) => <li key={c}><span>{NAMA_CHIP[c] ?? c}{T.kapan[c] && <><br /><small>paling sering dipakai GW{T.kapan[c]![0]} ({des(T.kapan[c]![1])}%)</small></>}</span><span>{des(n)}%</span></li>)}</ul></div>
        {skuad && <div><h3>Mereka punya, Anda tidak</h3><Daftar a={punya.filter((p) => !milik.has(p.id)).slice(0, 8)} f={(p) => `${des(x(p))}%`} /></div>}
        {skuad && <div><h3>Pembeda Anda</h3><p className="mut">Ada di skuad Anda, dimiliki kurang dari 25% dari mereka.</p><Daftar a={skuad.filter((p) => x(p) < 25).sort((a, b) => b.ep - a.ep).slice(0, 7)} f={(p) => `${des(x(p))}%`} /></div>}
        <div><h3>Paling banyak dimiliki</h3><Daftar a={punya.slice(0, 10)} f={(p) => <>{des(x(p))}%<span className="opp">semua {des(p.milik)}%</span></>} /></div>
      </div>
    </Band>
  );
}

/* ---------- Laga ---------- */
export function LagaPekan({ d }: { d: Fpl }) {
  const mx = Math.max(1, ...d.prediksi.flatMap((l) => [l.lh, l.la])), cs = (g: number) => bul(100 * Math.exp(-g));
  return (
    <Band lap id="laga">
      <h2>Laga GW{d.gw} yang paling banyak gol</h2>
      <p className="mut">Perkiraan gol dari kualitas peluang kedua tim musim ini, digabung dengan odds pertandingan. Kuning: 1,8 gol atau lebih. CS: peluang tidak kebobolan.</p>
      {d.prediksi.map((l) => <div className="dua" key={l.h + l.a}><div><b>{d.tim[l.h]}</b> {des2(l.lh)} <small>CS {cs(l.la)}%</small></div><div><b>{d.tim[l.a]}</b> {des2(l.la)} <small>CS {cs(l.lh)}%</small></div><i className={l.lh >= 1.8 ? 'b' : undefined} style={{ width: `${(l.lh / mx) * 100}%` }} /><i className={l.la >= 1.8 ? 'b' : undefined} style={{ width: `${(l.la / mx) * 100}%` }} /></div>)}
    </Band>
  );
}

/* ---------- Cedera ---------- */
export type BeritaPemain = { tautan: string; judul: string; media: string; terbit: string };
export function Cedera({ d, skuad, berita, rumor }: { d: Fpl; skuad: Pemain[] | null; berita: Map<number, BeritaPemain[]>; rumor: { p: Pemain; r: Rumor }[] }) {
  const milik = new Set(skuad?.map((p) => p.id)), sakit = d.pemain.filter((p) => p.kabar && !'un'.includes(p.status) && (milik.has(p.id) || p.milik >= 1)).sort((a, b) => b.milik - a.milik), saya = sakit.filter((p) => milik.has(p.id)), lain = sakit.filter((p) => !milik.has(p.id)), kartu = ambangKartu(d).slice(0, 10);
  const baris = (p: Pemain) => (
    <li key={p.id}>
      <div className="kp"><Gambar src={fotoPemain(p)} w={36} h={46} /><div><b>{p.n}</b> <small>{p.t}, dimiliki {des(p.milik)}%</small><br /><small>{kabarId(p.kabar)}{p.kabarPada && ` (${lalu(p.kabarPada)})`}</small></div><Kondisi p={p} /></div>
      <div className="gwr">{p.siap.map((s, i) => <span key={i}>GW{(d.gw ?? 0) + i} <b>{s < 0 ? 'tidak ada laga' : `${s}%`}</b>{s >= 0 && `, ${des(p.xp[i] ?? 0)} poin`}</span>)}</div>
      {(berita.get(p.id) ?? []).slice(0, 2).map((b) => <div key={b.tautan}><a href={b.tautan} target="_blank" rel="noopener noreferrer">{b.judul}</a> <small>{b.media}, {lalu(b.terbit)}</small></div>)}
    </li>
  );
  return (
    <Band id="cedera">
      <h2>Siapa yang meragukan</h2>
      <p className="mut">Persen di tiap GW: peluang bisa dimainkan menurut kabar resmi FPL. Beritanya dari sumber Lettura, 14 hari terakhir.</p>
      <div className="g2">
        <div>
          {skuad && <><h3>Skuad Anda</h3>{saya.length ? <ul className="inj">{saya.map(baris)}</ul> : <p>Tidak ada pemain Anda yang bermasalah.</p>}</>}
          <h3 className={skuad ? 'jarak' : undefined}>Pemain populer</h3>
          <ul className="inj">{lain.slice(0, 8).map(baris)}</ul>
          {lain.length > 8 && <details><summary>Lainnya ({lain.length - 8})</summary><ul className="inj">{lain.slice(8, 40).map(baris)}</ul></details>}
        </div>
        <div>
          <h3>Di ambang larangan main</h3>
          <Daftar a={kartu.map((k) => k.p)} f={(p) => <>{p.kuning} kuning<span className="opp">batas GW{kartu.find((k) => k.p === p)!.batas}{milik.has(p.id) && ', milik Anda'}</span></>} />
          <h3 className="jarak">Bisa pergi di bursa transfer</h3>
          {rumor.length ? <><ul className="l">{rumor.map(({ p, r }) => <li key={p.id}><span>{p.n} <small>{p.t}</small><br /><small>{TAHAP[r.tahap]}{milik.has(p.id) && ', milik Anda'}</small></span><span>{r.suhu}°</span></li>)}</ul><p className="mut">Suhunya dari Radar. Rumor ini belum mengubah poin harapan.</p></> : <p className="mut">Tidak ada pemain FPL dengan rumor pindah yang serius.</p>}
        </div>
      </div>
    </Band>
  );
}

/* ---------- Manajer lain ---------- */
export function ManajerLain({ d, vonis }: { d: Fpl; vonis: Map<number, Vonis> }) {
  const li = (a: Pemain[], n: (p: Pemain) => string) => <ul className="l">{a.map((p) => <li key={p.id}><span>{p.n} <small>{p.t}</small><br /><small>{n(p)}</small></span><span>{vonis.has(p.id) ? <Vonisnya v={vonis.get(p.id)!} /> : <>{des(p.ep)}<span className="opp">harapan GW{d.gw}</span></>}</span></li>)}</ul>;
  const harga = (p: Pemain) => (p.ubahHarga ? `, harga ${tanda(p.ubahHarga)}` : ''), top = (f: (p: Pemain) => number) => [...d.pemain].sort((a, b) => f(b) - f(a)).slice(0, 8), ubah = d.pemain.filter((p) => p.ubahHarga).sort((a, b) => b.milik - a.milik);
  return (
    <Band id="manajer">
      <h2>Apa yang dilakukan manajer lain</h2>
      <p className="mut">Transfer semua manajer FPL menjelang GW{d.gw}.</p>
      <div className="g3">
        <div><h3>Paling banyak dibeli</h3>{li(top((p) => p.masuk), (p) => `+${ribu(p.masuk)} manajer${harga(p)}`)}</div>
        <div><h3>Paling banyak dijual</h3>{li(top((p) => p.keluar), (p) => `−${ribu(p.keluar)} manajer${harga(p)}`)}</div>
        <div><h3>Harga berubah pekan ini</h3><p className="mut">Diurutkan dari yang paling banyak dimiliki.</p><Daftar a={ubah.slice(0, 10)} f={(p) => <>{tanda(p.ubahHarga)}<span className="opp">£{des(p.harga)} juta</span></>} kosong="Belum ada harga yang berubah." /></div>
      </div>
    </Band>
  );
}

/* ---------- Beda dengan Solio ---------- */
export function BedaSolio({ d }: { d: Fpl }) {
  const kiper = d.pemain.filter((p) => p.pos === 1 && p.ep > 0).sort((a, b) => b.ep - a.ep).slice(0, 8), pakai = [0, 3, 4, 5, 7, 8], cari = (x: (typeof SOLIO)[number]) => (d.gw === SOLIO_GW ? d.pemain.find((p) => p.n === x.n && p.t === x.kode)?.ep : undefined) ?? x.baru;
  const rata = (f: (x: (typeof SOLIO)[number]) => number) => SOLIO.reduce((s, x) => s + Math.abs(f(x) - x.solio), 0) / SOLIO.length, tz = SOLIO.find((x) => x.n === 'Tzolakis')!, laga = d.prediksi.filter((l) => l.pasar);
  return (
    <Band id="solio">
      <h2>Kenapa beda dengan Solio</h2>
      <p style={{ fontSize: 18 }}>Contohnya Tzolakis di GW{SOLIO_GW}, kiper Hull yang menjamu Liverpool. Solio memberi {des(tz.solio)} poin, Lettura tadinya {des(tz.lama)}, sekarang {des(cari(tz))}.</p>
      <div className="g2">
        <div>
          <ul className="als bsr">
            <Li c="r"><b>Liverpool dinilai terlalu lemah.</b> Lettura memperkirakan {des2(TZOLAKIS.golLama)} gol untuk Liverpool, hanya dari xG dan gol musim ini. Odds pertandingan menunjukkan sekitar {des2(TZOLAKIS.golPasar)} gol. Karena itu peluang clean sheet Hull terlihat terlalu besar.</Li>
            <Li c="g"><b>Yang dibetulkan:</b> odds sekarang ikut dihitung, untuk menilai kekuatan tim dan untuk laga yang odds-nya sudah keluar. Pemain Liverpool naik, pemain Hull turun.</Li>
            <Li>Sudah diuji: perkiraan gol jadi lebih tepat di GW6–16, tetapi untuk semua pemain sekaligus ketepatan poinnya di GW11–16 hampir sama. Perbaikannya terasa di laga yang penilaian timnya meleset, seperti Hull lawan Liverpool.</Li>
            <Li>Tzolakis tetap tidak serendah di Solio. Ia salah satu kiper dengan penyelamatan terbanyak, dan lawan yang banyak menembak justru menambah poin penyelamatannya.</Li>
            <Li>Rumus Solio tidak dibuka, jadi sisa selisihnya tidak bisa dipastikan sebabnya. Solio juga bukan jawaban yang pasti benar. Yang menilai keduanya adalah poin sebenarnya setelah pekan selesai.</Li>
          </ul>
        </div>
        <div>
          <h3>Dari mana poin Tzolakis</h3>
          <div className="scroll"><table className="odd"><thead><tr><th>Sumber</th><th className="n">Dulu</th><th className="n">Sekarang</th><th className="n">Beda</th></tr></thead>
            <tbody>{pakai.map((i) => <tr key={i}><td>{SUMBER_POIN[i]}</td><td className="n">{tanda(TZOLAKIS.lama[i], 2)}</td><td className="n">{tanda(TZOLAKIS.baru[i], 2)}</td><td className="n"><b>{tanda(TZOLAKIS.baru[i] - TZOLAKIS.lama[i], 2)}</b></td></tr>)}</tbody></table></div>
          <small>Dihitung 24 Desember 2026.</small>
        </div>
      </div>
      <h3 className="jarak">{SOLIO.length} pemain di foto Solio, GW{SOLIO_GW}</h3>
      <p className="mut">Beda rata-rata dengan Solio turun dari {des2(rata((x) => x.lama))} menjadi {des2(rata(cari))} poin. Angka Solio disalin dari foto layar 24 Desember 2026 dan tidak diperbarui otomatis.</p>
      <div className="scroll"><table className="odd"><thead><tr><th>Pemain</th><th className="n">Solio</th><th className="n">Lettura dulu</th><th className="n">Lettura sekarang</th><th className="n">Sisa beda</th></tr></thead>
        <tbody>{[...SOLIO].sort((a, b) => Math.abs(b.lama - b.solio) - Math.abs(a.lama - a.solio)).map((x) => <tr key={x.n}><td><b>{x.n}</b> <small>{x.kode}</small></td><td className="n">{des2(x.solio)}</td><td className="n">{des2(x.lama)}</td><td className="n"><b>{des2(cari(x))}</b></td><td className="n">{tanda(cari(x) - x.solio, 2)}</td></tr>)}</tbody></table></div>
      {kiper.length > 0 && <><h3 className="jarak">Dari mana poin kiper di GW{d.gw}</h3>
        <p className="mut">Rata-rata poin per sumber. Jumlahnya sama dengan poin harapan.</p>
        <div className="scroll"><table className="jdw"><thead><tr><th>Kiper</th>{pakai.map((i) => <th className="n" key={i}>{SUMBER_POIN[i]}</th>)}<th className="n">Jumlah</th></tr></thead><tbody>{kiper.map((p) => <tr key={p.id}><td><b>{p.n}</b> <small>{p.t}</small></td>{pakai.map((i) => <td className="n" key={i}>{tanda(p.rinci[i] ?? 0, 2)}</td>)}<td className="n"><b>{des2(p.ep)}</b></td></tr>)}</tbody></table></div></>}
      {laga.length > 0 && <><h3 className="jarak">Perkiraan gol GW{d.gw}: hitungan sendiri dan odds</h3>
        <p className="mut">Yang dipakai adalah gabungan keduanya. Makin jauh bedanya, makin besar pengaruhnya ke poin pemain.</p>
        <div className="scroll"><table className="odd"><thead><tr><th>Laga</th><th className="n">Hitungan sendiri</th><th className="n">Odds</th><th className="n">Dipakai</th></tr></thead><tbody>{[...laga].sort((a, b) => Math.abs(b.sendiri[0] - b.pasar![0]) + Math.abs(b.sendiri[1] - b.pasar![1]) - Math.abs(a.sendiri[0] - a.pasar![0]) - Math.abs(a.sendiri[1] - a.pasar![1])).map((l) => <tr key={l.h + l.a}><td>{d.tim[l.h]} v {d.tim[l.a]}</td>{[l.sendiri, l.pasar!, [l.lh, l.la]].map((g, i) => <td className="n" key={i}>{i === 2 ? <b>{des2(g[0])} – {des2(g[1])}</b> : `${des2(g[0])} – ${des2(g[1])}`}</td>)}</tr>)}</tbody></table></div></>}
    </Band>
  );
}
