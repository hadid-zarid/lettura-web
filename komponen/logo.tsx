'use client';
import { useEffect, useRef } from 'react';

/** Huruf L adalah sudut lapangan, TT adalah gawang. Bola ditendang dari sepak pojok L ke TT, sekali saat dibuka dan saat disentuh kursor. */
export function Logo({ lab = false }: { lab?: boolean }) {
  const s = useRef<SVGSVGElement>(null), jalan = useRef(false);
  const tendang = () => {
    const x = s.current?.querySelector('.blx'), y = s.current?.querySelector('.bly');
    if (!x || !y || jalan.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    jalan.current = true;
    const o = { duration: 1150, delay: 300, fill: 'both' as const };
    x.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(238px,0)' }], { ...o, easing: 'linear' });
    y.animate([
      { transform: 'translate(0,0)', opacity: 0, easing: 'cubic-bezier(.15,.6,.5,1)' }, { opacity: 1, offset: 0.04 },
      { transform: 'translate(0,-168px)', opacity: 1, offset: 0.52, easing: 'cubic-bezier(.5,0,.85,.45)' },
      { transform: 'translate(0,38px)', opacity: 1, offset: 0.9 }, { transform: 'translate(0,38px)', opacity: 0 },
    ], o).onfinish = () => { jalan.current = false; };
  };
  useEffect(tendang, []);
  return (
    <svg ref={s} onMouseEnter={tendang} className="logo" viewBox={`0 0 ${lab ? 1049 : 715} 160`} role="img" aria-label={lab ? 'Lettura Lab' : 'Lettura'}>
      <g fill="none" stroke="currentColor" strokeWidth="30" strokeMiterlimit="8">
        <path d="M15 0V145H114M205 15H142V145H205M142 80H198M216 15H392M253 15V160M355 15V160M419 0V113A32 32 0 0 0 483 113V0M528 160V15H558A35 35 0 0 1 558 85H528M636 160V47A32 32 0 0 1 700 47V160M636 113H700" />
        <path d="M39 83.5A37.5 37.5 0 0 1 76.5 121" stroke="var(--aksen)" strokeWidth="75" strokeDasharray="59 400" />
        {lab && <path transform="translate(759)" stroke="var(--aksen)" d="M15 0V145H78M101 160V47A32 32 0 0 1 165 47V160M101 113H165M210 79V15H239A32 32 0 0 1 239 79H210V145H242A33 33 0 0 0 242 79H235" />}
      </g>
      <path fill="currentColor" d="M547 96H579L611 160H577Z" />
      <g className="blx"><circle className="bly" cx="66" cy="102" r="17" fill="currentColor" opacity="0" /></g>
    </svg>
  );
}
