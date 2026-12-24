import type { Metadata } from 'next';
import { seo } from '@/lib/seo';
import Link from 'next/link';
import { tautPemain } from '@/komponen/pemain';
import { KartuRumor } from '@/komponen/rumor';
import { Band, DaftarBerita } from '@/komponen/ui';
import { tanpaKembar } from '@/lib/baca';
import { ambilRadar } from '@/lib/data';
import { jurnalisBerita, JURNALIS, kelompokJurnalis, liputan, type Jurnalis } from '@/lib/jurnalis';
import { KLUB, KLUB_UTAMA, LIGA, namaKlub } from '@/lib/klub';
import { kelasSuhu, SUHU, type Rumor } from '@/lib/radar';

export const metadata: Metadata = seo({ judul: 'Rumor transfer pemain hari ini', uraian: 'Rumor transfer dari liga top Eropa dan Indonesia, lengkap dengan suhu yang menunjukkan seberapa serius kabarnya dan siapa sumbernya.', jalur: '/radar' });
export const dynamic = 'force-dynamic';

function DaftarJurnalis({ isi, jumlah }: { isi: Jurnalis[]; jumlah: Map<Jurnalis, number> }) {
  return <ul className="l">{isi.map((j) => { const n = jumlah.get(j) ?? 0, ket = [j.media, liputan(j), n > 0 && `${n} berita`].filter(Boolean).join(', '); return <li key={j.nama}><span><b>{j.nama}</b>{ket && <><br /><small>{ket}</small></>}</span><span><span className={`t${j.tier === 1 ? ' t1' : ''}`}>tier {j.tier}</span></span></li>; })}</ul>;
}

export default async function Radar({ searchParams }: { searchParams: Promise<{ liga?: string }> }) {
  const { liga } = await searchParams, l = typeof liga === 'string' && (Object.hasOwn(LIGA, liga) || liga === KLUB_UTAMA || liga === 'panas') ? liga : '';
  const { b, rumor, lain } = await ambilRadar();
  const jalan = rumor.filter((r) => r.bantah < 50), tetap = rumor.filter((r) => r.bantah >= 50), klub = (r: Rumor) => [r.p.k, ...r.ke];
  const isi = jalan.filter((r) => !l || (l === 'panas' ? r.suhu >= 60 : l === KLUB_UTAMA ? klub(r).includes(l) : klub(r).some((k) => KLUB[k].liga === l))), p1 = jalan[0], arah = p1 && (p1.ke[0] ? namaKlub(p1.ke[0]) : p1.keLain);
  const hwg = tanpaKembar(b.filter((x) => /\bhere we go\b/i.test(x.judul)), 6), luar = tanpaKembar(lain.filter((x) => !l || l === 'panas' || (l === KLUB_UTAMA ? x.klub.includes(l) : x.liga.includes(l))).sort((x, y) => y.tahap - x.tahap || y.terbit.localeCompare(x.terbit)), 16);
  const jumlah = new Map<Jurnalis, number>(), pekan = Date.now() - 8 * 864e5;
  let ditulis = 0;
  for (const x of b) { if (Date.parse(x.terbit) < pekan) continue; const a = jurnalisBerita(x); if (a.length) ditulis++; for (const j of a) jumlah.set(j, (jumlah.get(j) ?? 0) + 1); }
  return (
    <>
      <Band>
        <h1>{p1 ? <>{p1.p.n}{p1.tahap >= 5 && arah ? ` menuju ${arah}` : ' paling panas hari ini'}</> : 'Radar transfer'}</h1>
        <p style={{ marginTop: 16 }}>Satu kartu per pemain, diurutkan dari suhu tertinggi. Satu media gosip saja tidak bisa membuat rumor terlihat hampir jadi. <a href="#suhu"><b>Lihat arti tiap suhu</b></a></p>
        <nav className="ctl" aria-label="Saring rumor">{[['', 'Semua'], ['panas', '60° ke atas'], [KLUB_UTAMA, 'Real Madrid'], ...Object.entries(LIGA)].map(([k, n]) => <Link key={k} href={k ? `/radar?liga=${k}` : '/radar'} aria-current={k === l ? 'true' : undefined}>{n}</Link>)}</nav>
        {isi.length ? <div className="rad">{isi.slice(0, 60).map((r) => <KartuRumor key={r.p.id} r={r} />)}</div> : <p>{l === 'panas' ? 'Belum ada rumor yang mencapai 60°.' : 'Belum ada rumor pemain untuk pilihan ini dalam dua minggu terakhir.'}</p>}
      </Band>
      <Band id="suhu"><h2>Arti suhunya</h2><p>Suhu mengukur seberapa jauh dan seberapa ramai sebuah rumor, bukan peluang dalam persen. 60% nilainya dari tahap transfer, 40% dari berapa media yang memberitakan, tier medianya, dan seberapa baru kabarnya. “Here we go” dari Fabrizio Romano dihitung setara tes medis. Kalau dibantah, suhunya turun.</p>
        <ol className="skala">{SUHU.map(([n, nama, ket], i) => { const j = jalan.filter((r) => kelasSuhu(r.suhu) === i).length; return <li key={n} className={`sk${i}`}><b>{n}–{i < 4 ? n + 19 : 100}°</b><h3>{nama}</h3><p>{ket}</p><small>{j ? `${j} rumor sekarang` : 'Tidak ada rumor sekarang'}</small></li>; })}</ol>
      </Band>
      <Band lap><div className="g2">
        <div><h2>Papan Here We Go</h2><p className="mut">Berita dua minggu ini yang memuat kalimat khas Fabrizio Romano.</p><DaftarBerita isi={hwg} foto={false} kosong="Belum ada “here we go” dalam dua minggu ini." /></div>
        <div><h2>Bertahan atau batal</h2><p className="mut">Rumor yang dibantah, atau pemain yang justru membahas kontrak baru.</p>{tetap.length ? <ul className="l">{tetap.slice(0, 8).map((r) => <li key={r.p.id}><span><Link href={tautPemain(r.p)} prefetch={false}><b>{r.p.n}</b></Link> <small>{namaKlub(r.p.k)}</small><br /><a href={r.sinyal[0].tautan} target="_blank" rel="noopener noreferrer" lang={r.sinyal[0].bahasa}>{r.sinyal[0].judul}</a></span><span className="t g">{r.kontrak ? 'kontrak' : 'dibantah'}</span></li>)}</ul> : <p>Tidak ada dalam dua minggu ini.</p>}</div>
      </div></Band>
      {luar.length > 0 && <Band><h2>Rumor lainnya</h2><p>Judul yang tidak menyebut nama, atau pemainnya di luar tujuh liga Lettura.</p><div className="g2">{[0, 1].map((s) => <DaftarBerita key={s} isi={luar.filter((_, i) => i % 2 === s)} kosong="" />)}</div></Band>}
      <Band id="jurnalis"><h2>{JURNALIS.length} jurnalis yang dikenali</h2>
        <p>{ditulis > 0 && `${ditulis.toLocaleString('id-ID')} berita dalam 8 hari terakhir ditulis oleh mereka atau mengutip mereka. `}Tingkatnya diringkas dari dua daftar jurnalis transfer, <a href="https://thefootballtransferdesk.com/source-ratings" target="_blank" rel="noopener noreferrer">The Football Transfer Desk</a> dan <a href="https://thefalse9.com/2026/10/arsenal-transfer-journalists-tier-list.html" target="_blank" rel="noopener noreferrer">The False 9</a>. Fabrizio Romano dihitung tier 2, dan baru naik ke tier 1 saat menulis “here we go”. Daftar seperti ini belum ada untuk liga Indonesia, jadi di sana yang dinilai medianya.</p>
        <p className="mut">Tier berlaku untuk klub liputannya, di luar itu turun satu tingkat. Media yang hanya mengutip naik paling banyak satu tingkat.</p>
        <div className="g3 jarak">{kelompokJurnalis(jumlah).map(([n, a]) => <div key={n}><h3>{n}</h3><DaftarJurnalis isi={a.slice(0, 7)} jumlah={jumlah} />{a.length > 7 && <details><summary>{a.length - 7} lainnya</summary><DaftarJurnalis isi={a.slice(7)} jumlah={jumlah} /></details>}</div>)}</div>
      </Band>
    </>
  );
}
