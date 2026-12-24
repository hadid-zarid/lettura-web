import type { Metadata } from 'next';
import { seo } from '@/lib/seo';
import Link from 'next/link';
import { Angka } from '@/komponen/angka';
import { DaftarPemain, FotoPemain, tautPemain } from '@/komponen/pemain';
import { Band } from '@/komponen/ui';
import { ambilPemainLiga } from '@/lib/data';
import { KLUB, LIGA, namaKlub } from '@/lib/klub';
import { POSISI, saringPemain, URUT } from '@/lib/pemain';

export async function generateMetadata({ searchParams }: { searchParams: Promise<Cari> }): Promise<Metadata> {
  const s = await searchParams, liga = typeof s.liga === 'string' && Object.hasOwn(LIGA, s.liga) ? s.liga : '', n = liga ? LIGA[liga] : 'liga top Eropa dan Indonesia';
  // Hasil saringan dan halaman lanjutan tidak masuk Google, tetapi tautan di dalamnya tetap diikuti.
  return seo({ judul: `Pemain ${n}: statistik dan pencetak gol`, uraian: `Daftar pemain ${n} musim ini dengan jumlah laga, gol, dan assist. Bisa dicari menurut nama, klub, dan posisi.`, jalur: liga ? `/pemain?liga=${liga}` : '/pemain', indeks: !['klub', 'pos', 'q', 'urut', 'hal'].some((k) => s[k]) });
}
export const dynamic = 'force-dynamic';
const ISI = 48;
type Cari = Record<string, string | string[] | undefined>;

export default async function HalamanPemain({ searchParams }: { searchParams: Promise<Cari> }) {
  const s = await searchParams, ambil = (n: string) => { const v = s[n]; return (Array.isArray(v) ? v[0] : v) ?? ''; }, sah = (n: string, d: object) => { const v = ambil(n); return Object.hasOwn(d, v) ? v : ''; };
  const liga = sah('liga', LIGA), klub0 = sah('klub', KLUB), klub = klub0 && KLUB[klub0].liga === liga ? klub0 : '', indo = liga.startsWith('idn'), pos = indo ? '' : sah('pos', POSISI), urut = sah('urut', URUT) || (liga === 'idn2' ? 'main' : 'gol'), q = ambil('q').slice(0, 60);
  const semua = await ambilPemainLiga(liga ? [liga] : Object.keys(LIGA)), hasil = saringPemain(semua, { klub, pos, q, urut });
  const akhir = Math.max(1, Math.ceil(hasil.length / ISI)), hal = Math.min(akhir, Math.max(1, Math.trunc(Number(ambil('hal'))) || 1));
  const alamat = (g: Record<string, string | number>) => { const u = new URLSearchParams(Object.entries({ liga, klub, pos, q, urut: sah('urut', URUT), ...g }).filter(([, v]) => v !== '').map(([a, b]) => [a, String(b)])); return `/pemain${u.size ? `?${u}` : ''}`; };
  const top = saringPemain(semua, { urut: 'gol' }).filter((p) => p.gol).slice(0, 5), polosan = !klub && !pos && !q && hal === 1;
  return (
    <>
      <Band lap>
        <div className="g2">
          <div>
            <h1>Pemain</h1>
            <p style={{ marginTop: 14, fontSize: 18 }}><Angka n={semua.length} /> pemain dari <Angka n={new Set(semua.map((p) => p.k)).size} /> klub {liga ? LIGA[liga] : 'di tujuh liga'}. Statistiknya dari liga musim ini.</p>
          </div>
          {polosan && top.length > 0 && <div>
            <h3>Pencetak gol terbanyak{liga ? ` ${LIGA[liga]}` : ''}</h3>
            <ol className="skorer">{top.map((p) => <li key={p.id}><FotoPemain p={p} /><div><span><strong><Link href={tautPemain(p)} prefetch={false}>{p.n}</Link></strong> <small>{namaKlub(p.k)}</small></span><i style={{ width: `${(p.gol! / top[0].gol!) * 100}%` }} /></div><b><Angka n={p.gol!} /></b></li>)}</ol>
          </div>}
        </div>
      </Band>
      <Band>
        <nav className="ctl" aria-label="Liga"><Link href="/pemain" aria-current={liga ? undefined : 'page'}>Semua liga</Link>{Object.entries(LIGA).map(([l, n]) => <Link key={l} href={`/pemain?liga=${l}`} aria-current={liga === l ? 'page' : undefined}>{n}</Link>)}</nav>
        <form className="ctl" role="search" key={`${liga}|${klub}|${pos}|${urut}|${q}`}>
          {liga && <input type="hidden" name="liga" value={liga} />}
          <input type="search" name="q" defaultValue={q} placeholder="Nama pemain" aria-label="Nama pemain" />
          {liga && <select name="klub" defaultValue={klub} aria-label="Klub"><option value="">Semua klub</option>{Object.keys(KLUB).filter((k) => KLUB[k].liga === liga).sort((a, b) => namaKlub(a).localeCompare(namaKlub(b), 'id')).map((k) => <option key={k} value={k}>{namaKlub(k)}</option>)}</select>}
          {!indo && <select name="pos" defaultValue={pos} aria-label="Posisi"><option value="">Semua posisi</option>{Object.entries(POSISI).map(([a, n]) => <option key={a} value={a}>{n}</option>)}</select>}
          <select name="urut" defaultValue={urut} aria-label="Urutan">{Object.entries(URUT).filter(([a]) => liga !== 'idn2' || !['gol', 'assist'].includes(a)).map(([a, n]) => <option key={a} value={a}>{n}</option>)}</select>
          <button type="submit">Cari</button>
        </form>
        {(indo || !liga) && <p className="mut">{liga === 'idn2' ? 'I.League tidak mencantumkan posisi, gol, dan assist pemain Liga 2.' : liga ? 'I.League tidak mencantumkan posisi. Gol dan assist hanya ada untuk sepuluh teratas.' : 'Pemain Indonesia tidak punya data posisi, dan gol serta assist hanya ada untuk sepuluh teratas Super League.'}</p>}
        {hasil.length ? <>
          <p>{hasil.length.toLocaleString('id-ID')} pemain{akhir > 1 && `, halaman ${hal} dari ${akhir}`}</p>
          <DaftarPemain isi={hasil.slice((hal - 1) * ISI, hal * ISI)} />
          {akhir > 1 && <nav className="ctl jarak" aria-label="Halaman daftar">{hal > 1 && <Link href={alamat({ hal: hal - 1 })}>Sebelumnya</Link>}{hal < akhir && <Link href={alamat({ hal: hal + 1 })}>Berikutnya</Link>}</nav>}
        </> : <p>{semua.length ? <>Tidak ada pemain yang cocok. <Link href={liga ? `/pemain?liga=${liga}` : '/pemain'}>Hapus pencarian</Link></> : 'Data pemain belum diambil. Buka Pengaturan, lalu klik "Ambil data pemain".'}</p>}
      </Band>
    </>
  );
}
