import type { ReactNode } from 'react';

const TITIK = [[60, 150], [130, 60], [215, 130], [300, 50], [345, 165]], GOL = [390, 100];
const JALUR = `M${[...TITIK, GOL].map((t) => t.join(' ')).join('L')}`;

/** Satu serangan: lima operan lalu gol. Dipakai saat server lambat (loading.tsx) dan saat jaringan lambat (pindah.tsx). */
export function LayarTunggu({ children, pesan = 'Tunggu bentar, lagi ambil datanya' }: { children?: ReactNode; pesan?: string }) {
  return (
    <div className="tunggu" role="status">
      <svg viewBox="0 0 420 210" aria-hidden="true">
        <g className="tg-l"><path d="M10 10H410V200H10ZM210 10V200" /><circle cx="210" cy="105" r="34" /><path d="M10 55H62V155H10M410 55H358V155H410" /></g>
        <g className="tg-n"><path d="M400 82h16v36h-16M404 82v36M410 82v36M400 91h16M400 100h16M400 109h16" /></g>
        <path className="tg-j" d={JALUR} pathLength={100} />
        {TITIK.map(([x, y], i) => <circle key={x} className={`tg-p p${i}`} cx={x} cy={y} r="9" />)}
        <circle className="tg-b" r="6" style={{ offsetPath: `path("${JALUR}")` }} />
      </svg>
      <p className="tg-t">{pesan}</p>
      {children ?? <p className="tg-lama">Agak lama dari biasanya. Masih dicoba.</p>}
    </div>
  );
}
