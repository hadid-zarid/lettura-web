import Link from 'next/link';
import type { ReactNode } from 'react';
import { TAHAP, type Berita } from '@/lib/baca';
import { KLUB, namaKlub } from '@/lib/klub';
import { lalu } from '@/lib/waktu';

/** Huruf L adalah sudut lapangan sekaligus sudut halaman yang dibuka, dan TT adalah gawang. */
export function Logo({ lab = false }: { lab?: boolean }) {
  return (
    <svg className="logo" viewBox={`0 0 ${lab ? 1049 : 715} 160`} role="img" aria-label={lab ? 'Lettura Lab' : 'Lettura'}>
      <g fill="none" stroke="currentColor" strokeWidth="30" strokeMiterlimit="8">
        <path d="M15 0V145H114M205 15H142V145H205M142 80H198M216 15H392M253 15V160M355 15V160M419 0V113A32 32 0 0 0 483 113V0M528 160V15H558A35 35 0 0 1 558 85H528M636 160V47A32 32 0 0 1 700 47V160M636 113H700" />
        <path d="M39 83.5A37.5 37.5 0 0 1 76.5 121" stroke="var(--aksen)" strokeWidth="75" strokeDasharray="59 400" />
        {lab && <path transform="translate(759)" stroke="var(--aksen)" d="M15 0V145H78M101 160V47A32 32 0 0 1 165 47V160M101 113H165M210 79V15H239A32 32 0 0 1 239 79H210V145H242A33 33 0 0 0 242 79H235" />}
      </g>
      <path fill="currentColor" d="M547 96H579L611 160H577Z" />
    </svg>
  );
}

export const Garis = () => (
  <svg className="garis" viewBox="0 0 1200 560" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#7ea3e4" strokeWidth="3" aria-hidden="true">
    <path d="M600-20v600M-20 120h190v320H-20M1220 120h-190v320h190M-20 200h80v160h-80M1220 200h-80v160h80" /><circle cx="600" cy="280" r="118" />
  </svg>
);

export const Band = ({ children, lap, id }: { children: ReactNode; lap?: boolean; id?: string }) => (
  <section className={`band${lap ? ' lap' : ''}`} id={id}><div className="in">{children}</div></section>
);

export const Warna = ({ k }: { k: string }) => (
  <i className="warna" aria-hidden="true" style={{ background: `linear-gradient(90deg, ${KLUB[k]?.w1} 50%, ${KLUB[k]?.w2} 50%)` }} />
);

export const TautKlub = ({ k }: { k: string }) => <Link href={`/klub/${k}`}>{namaKlub(k)}</Link>;

const TIER = ['', 'sumber terpercaya', 'media besar', 'gosip dan agregator'];

export function DaftarBerita({ isi, besar, tanpa, kosong = 'Belum ada berita dalam tujuh hari terakhir.' }: { isi: Berita[]; besar?: boolean; tanpa?: string; kosong?: string }) {
  if (!isi.length) return <p className="mut">{kosong}</p>;
  return (
    <ul className={`l brt${besar ? ' besar1' : ''}`}>
      {isi.map((b) => (
        <li key={b.tautan}>
          <a className="jd" href={b.tautan} target="_blank" rel="noopener noreferrer" lang={b.bahasa}>{b.judul}</a>
          <div className="m">
            <span className={`t${b.tier === 1 ? ' t1' : ''}`} title={`Tier ${b.tier}: ${TIER[b.tier]}`}>{b.media}</span>
            <span>{lalu(b.terbit)}</span>
            {b.tahap > 0 && <span className={`t${b.tahap >= 5 ? ' r' : ''}`}>{TAHAP[b.tahap]}</span>}
            {b.cedera && <span className="t w2">Cedera</span>}
            {b.klub.filter((k) => k !== tanpa).slice(0, 3).map((k) => <TautKlub key={k} k={k} />)}
          </div>
        </li>
      ))}
    </ul>
  );
}
