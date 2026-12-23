import Link from 'next/link';
import { TAHAP, tanpaKembar } from '@/lib/baca';
import { namaKlub } from '@/lib/klub';
import { POSISI } from '@/lib/pemain';
import { kelasSuhu, SUHU, type Rumor } from '@/lib/radar';
import { lalu } from '@/lib/waktu';
import { FotoPemain, tautPemain } from './pemain';
import { Lambang } from './ui';

const Klub = ({ k }: { k: string }) => <Link href={`/klub/${k}`}><Lambang k={k} w={26} />{namaKlub(k)}</Link>;
export function KartuRumor({ r, penuh }: { r: Rumor; penuh?: boolean }) {
  const panas = r.suhu >= 60, { p } = r;
  return (
    <article className={`kartu${panas ? ' pn' : ''}`}>
      <div className="kp">
        {!penuh && <FotoPemain p={p} />}
        <div>{penuh ? <h3>{TAHAP[r.tahap]}</h3> : <h3><Link href={tautPemain(p)} prefetch={false}>{p.n}</Link></h3>}<small>{!penuh && p.pos && `${POSISI[p.pos]}, `}pertama terdengar {lalu(r.awal)}</small></div>
        <b className={`suhu${panas ? ' pn' : ''}`}>{r.suhu}°<span>{SUHU[kelasSuhu(r.suhu)][1]}</span></b>
      </div>
      <div className="arah">
        {r.datang ? <><small>bergabung dengan</small><Klub k={p.k} /></> : <><Klub k={p.k} />
          {r.ke.length || r.keLain ? <><svg width="26" height="12" viewBox="0 0 26 12" role="img" aria-label="menuju"><path d="M0 6h22M17 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.5" /></svg>{r.ke.length ? r.ke.map((k) => <Klub key={k} k={k} />) : <span>{r.keLain}</span>}</> : <small>klub tujuan belum disebut</small>}</>}
      </div>
      <div>
        <div className="tgg" aria-hidden="true">{TAHAP.slice(1).map((t, i) => <i key={t} className={i < r.tahap ? 'on' : undefined} />)}</div>
        {!penuh && <b>{TAHAP[r.tahap]}</b>} {r.hwg && <span className="t k">Here we go</span>} <small>{r.media === 1 ? (r.tahap > 4 ? 'menurut 1 media saja' : '1 media') : `${r.media} media`}</small> {r.bantah >= 25 && <span className="t w2">{r.kontrak ? 'ada kabar kontrak' : 'ada bantahan'}</span>}
      </div>
      <ul className="sg">{tanpaKembar(r.sinyal, penuh ? 8 : 3).map((b) => <li key={b.tautan}><a href={b.tautan} target="_blank" rel="noopener noreferrer" lang={b.bahasa}>{b.judul}</a><br /><small>{b.media} (tier {b.tier}), {lalu(b.terbit)}</small></li>)}</ul>
    </article>
  );
}
