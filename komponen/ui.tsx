import Link from 'next/link';
import type { ReactNode } from 'react';
import { TAHAP, type Berita } from '@/lib/baca';
import { fotoStadion, KLUB, logoKlub, namaKlub } from '@/lib/klub';
import type { Baris, Pertandingan, Sisi } from '@/lib/laga';
import { lalu } from '@/lib/waktu';
import { Gambar } from './gambar';

export const Band = ({ children, lap, id }: { children: ReactNode; lap?: boolean; id?: string }) => (
  <section className={`band${lap ? ' lap' : ''}`} id={id}><div className="in">{children}</div></section>
);

/** Jersey dua warna: pengganti kalau logo klub tidak bisa dimuat. */
const Kaos = ({ k, w }: { k: string; w: number }) => (
  <svg width={w} height={w} viewBox="0 0 100 96" aria-hidden="true"><path d="M33 4 4 19l10 25 12-5v53h48V39l12 5 10-25L67 4c-3 9-31 9-34 0Z" fill={KLUB[k]?.w1 ?? '#8a8f98'} stroke={KLUB[k]?.w2 ?? '#fff'} strokeWidth="5" /></svg>
);
export const Lambang = ({ k, w = 28 }: { k: string; w?: number }) => (
  <Gambar src={logoKlub(k)} w={w} h={w} className="lbg" ganti={<Kaos k={k} w={w} />} />
);
const LambangSisi = ({ s, w }: { s: Sisi; w: number }) => (s.k ? <Lambang k={s.k} w={w} /> : <Gambar src={s.logo} w={w} h={w} className="lbg" />);

export const TautKlub = ({ k }: { k: string }) => <Link href={`/klub/${k}`}>{namaKlub(k)}</Link>;

const sumberFoto = (u?: string) => { const m = u && /\/(commons|en)\/thumb\/\w\/\w\w\/([^/]+)\//.exec(u); return m ? `https://${m[1] === 'en' ? 'en.wikipedia' : 'commons.wikimedia'}.org/wiki/File:${m[2]}` : null; };

/** Bagian pembuka dengan foto stadion di belakangnya. */
export function Poster({ stadion, foto, merah, children }: { stadion?: string | null; foto?: string; merah?: boolean; children: ReactNode }) {
  const u = foto ?? (stadion ? fotoStadion(stadion) : undefined), kredit = sumberFoto(u);
  return (
    <section className={`band lap pst${merah ? ' mrh' : ''}`}>
      <Gambar src={u} w={960} h={640} className="pst-foto" utama />
      <div className="in">{children}{kredit && <a className="krd" href={kredit} target="_blank" rel="noopener noreferrer">Foto stadion: Wikimedia</a>}</div>
    </section>
  );
}

const NamaSisi = ({ s }: { s: Sisi }) => { const n = s.k ? namaKlub(s.k) : s.nama; return s.k ? <Link href={`/klub/${s.k}`}>{n}</Link> : <span>{n}</span>; };
export const namaSisi = (s: Sisi) => (s.k ? namaKlub(s.k) : s.nama);

export function Duel({ l, tengah }: { l: Pertandingan; tengah: string }) {
  return (
    <div className="duel">
      <div><span className="plt"><LambangSisi s={l.h} w={150} /></span><NamaSisi s={l.h} /></div>
      <b className={tengah.length > 4 ? 'jam' : undefined}>{tengah}</b>
      <div><span className="plt"><LambangSisi s={l.a} w={150} /></span><NamaSisi s={l.a} /></div>
    </div>
  );
}

export function BarisLaga({ l, k, kapan }: { l: Pertandingan; k?: string; kapan: string }) {
  const usai = l.status !== 'nanti', saya = l.h.k === k ? l.h : l.a, lawan = l.h.k === k ? l.a : l.h, beda = usai && k ? (saya.skor ?? 0) - (lawan.skor ?? 0) : null;
  return (
    <li className="lg1">
      <span className="lg1-t"><LambangSisi s={l.h} w={26} />{namaSisi(l.h)}</span>
      <b className={beda == null ? '' : beda > 0 ? 'mng' : beda < 0 ? 'klh' : 'sri'}>{usai ? `${l.h.skor ?? '-'}–${l.a.skor ?? '-'}` : 'vs'}</b>
      <span className="lg1-t"><LambangSisi s={l.a} w={26} />{namaSisi(l.a)}</span>
      <small>{l.lomba ? `${l.lomba}, ` : ''}{kapan}</small>
    </li>
  );
}

export function Klasemen({ isi, n = 20, aku }: { isi: Baris[]; n?: number; aku?: string }) {
  const pos = isi.findIndex((x) => x.k === aku);
  const pilih = isi.map((x, i) => ({ ...x, i })).filter((x) => x.i < n || x.i === pos);
  return (
    <table className="klas">
      <thead><tr><th>#</th><th>Klub</th><th className="n">Main</th><th className="n">Selisih</th><th className="n">Poin</th></tr></thead>
      <tbody>{pilih.map((r) => (
        <tr key={r.nama} className={r.k === aku ? 'aku' : undefined}><td>{r.i + 1}</td>
          <td>{r.k ? <Link href={`/klub/${r.k}`}><Lambang k={r.k} w={24} />{namaKlub(r.k)}</Link> : r.nama}</td>
          <td className="n">{r.main}</td><td className="n">{r.selisih > 0 ? '+' : ''}{r.selisih}</td><td className="n"><b>{r.poin}</b></td></tr>
      ))}</tbody>
    </table>
  );
}

const TIER = ['', 'sumber terpercaya', 'media besar', 'gosip dan agregator'];
function Ket({ b, tanpa }: { b: Berita; tanpa?: string }) {
  return (
    <div className="m">
      <span className={`t${b.tier === 1 ? ' t1' : ''}`} title={`Tier ${b.tier}: ${TIER[b.tier]}`}>{b.media}</span>
      <span>{lalu(b.terbit)}</span>
      {b.tahap > 0 && <span className={`t${b.tahap >= 5 ? ' r' : ''}`}>{TAHAP[b.tahap]}</span>}
      {b.cedera && <span className="t w2">Cedera</span>}
      {b.klub.filter((k) => k !== tanpa).slice(0, 2).map((k) => <TautKlub key={k} k={k} />)}
    </div>
  );
}
const Judul = ({ b, c }: { b: Berita; c: string }) => <a className={c} href={b.tautan} target="_blank" rel="noopener noreferrer" lang={b.bahasa}>{b.judul}</a>;

/** Berita utama dengan foto besar. */
export function BeritaUtama({ b, tanpa, sedang, utama }: { b?: Berita; tanpa?: string; sedang?: boolean; utama?: boolean }) {
  if (!b) return null;
  return <article className={`utm${sedang ? ' sdg' : ''}`}><Gambar src={b.gambar} w={960} h={540} className="utm-foto" utama={utama} /><Judul b={b} c="utm-j" /><Ket b={b} tanpa={tanpa} /></article>;
}

/** Berita berfoto didahulukan untuk tempat utama, selama tidak jauh di bawah urutan. */
export function pisahUtama<T extends Berita>(a: T[]): [T | undefined, T[]] {
  const u = a.slice(0, 5).find((x) => x.gambar) ?? a[0];
  return [u, a.filter((x) => x !== u)];
}

export function DaftarBerita({ isi, foto = true, tanpa, kosong = 'Belum ada berita dalam tujuh hari terakhir.' }: { isi: Berita[]; foto?: boolean; tanpa?: string; kosong?: string }) {
  if (!isi.length) return kosong ? <p className="mut">{kosong}</p> : null;
  return (
    <ul className="brs1">
      {isi.map((b) => <li key={b.tautan}><div><Judul b={b} c="jd" /><Ket b={b} tanpa={tanpa} /></div>{foto && <Gambar src={b.gambar} w={132} h={88} className="kcl" />}</li>)}
    </ul>
  );
}
