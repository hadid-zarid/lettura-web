'use client';
import { useEffect, useRef } from 'react';

/** Angka yang menghitung naik sekali saat terlihat. Server sudah mengirim angka akhirnya, jadi tetap terbaca tanpa JavaScript. */
export function Angka({ n }: { n: number }) {
  const r = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const e = r.current;
    if (!e || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    const tulis = (x: number) => { e.textContent = Math.round(x).toLocaleString('id-ID'); };
    const o = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      o.disconnect();
      const t0 = performance.now(), langkah = (t: number) => { const p = Math.min(1, Math.max(0, (t - t0) / 900)); tulis(n * (1 - (1 - p) ** 3)); if (p < 1) id = requestAnimationFrame(langkah); };
      id = requestAnimationFrame(langkah);
    });
    o.observe(e);
    return () => { o.disconnect(); cancelAnimationFrame(id); tulis(n); };
  }, [n]);
  return <span ref={r}>{n.toLocaleString('id-ID')}</span>;
}
