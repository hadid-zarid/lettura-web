'use client';
import { useState } from 'react';

type Titik = { gw: number; peringkat: number; poin: number; rata: number };
const angka = (n: number) => n.toLocaleString('id-ID');
/** Peringkat dunia per GW dengan skala log: makin tinggi makin baik. Sentuh atau arahkan ke satu pekan untuk membaca angkanya. */
export function GrafikPeringkat({ isi, garis, target }: { isi: Titik[]; garis: { r: number; nama: string }[]; target: number }) {
  const akhir = isi.length - 1, [i, setI] = useState(akhir), lo = Math.log10(target * 0.6), hi = Math.log10(Math.max(6e6, ...isi.map((s) => s.peringkat)) * 1.15);
  const y = (r: number) => Math.max(0, Math.min(100, ((Math.log10(r) - lo) / (hi - lo)) * 100)), x = (g: number) => ((g - 1) / 37) * 100, s = isi[i], z = isi[akhir];
  return (
    <div>
      <div className="grf" role="group" aria-label={`Peringkat dunia dari GW${isi[0].gw} sampai GW${z.gw}: dari ${angka(isi[0].peringkat)} ke ${angka(z.peringkat)}`}>
        {garis.map((g) => <i key={g.r} className={`gr${g.r === target ? ' tg' : ''}`} style={{ top: `${y(g.r)}%` }}><span>{g.nama}</span></i>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d={`M${x(z.gw)} ${y(z.peringkat)}L100 ${y(target)}`} stroke="#ffdd33" strokeOpacity=".7" strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" /><polyline points={isi.map((t) => `${x(t.gw).toFixed(2)},${y(t.peringkat).toFixed(2)}`).join(' ')} stroke="#ffdd33" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
        <b className="tk" style={{ left: `${x(s.gw)}%`, top: `${y(s.peringkat)}%` }} />
        {isi.map((t, k) => <button key={t.gw} type="button" style={{ left: `${x(t.gw) - 1.35}%`, width: '2.7%' }} aria-label={`GW${t.gw}`} aria-pressed={k === i} onPointerEnter={() => setI(k)} onFocus={() => setI(k)} onClick={() => setI(k)} />)}
      </div>
      <div className="grx"><span>GW1</span><span style={{ left: `${x(z.gw)}%` }}>GW{z.gw}</span><span>GW38</span></div>
      <p aria-live="polite" style={{ marginTop: 12 }}><b>GW{s.gw}</b>: peringkat {angka(s.peringkat)}, {s.poin} poin, rata-rata dunia {s.rata}.</p>
    </div>
  );
}
