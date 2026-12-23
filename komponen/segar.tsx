'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/** Meminta berita baru saat situs dibuka, lalu tiap 5 menit selama tabnya terlihat. Server yang memutuskan perlu atau tidak. */
export function Segar() {
  const router = useRouter(), jalan = useRef(false), [ada, setAda] = useState(false);
  useEffect(() => {
    const cek = async () => {
      if (jalan.current || document.hidden) return;
      jalan.current = true;
      try {
        const r = await fetch('/api/segar', { method: 'POST' });
        if (r.ok && !r.redirected && ((await r.json()) as { baru?: boolean }).baru) {
          // Halaman yang sedang dibaca tidak digeser tiba-tiba.
          if (scrollY < 200) router.refresh(); else setAda(true);
        }
      } catch { /* Dicoba lagi pada putaran berikutnya. */ } finally { jalan.current = false; }
    };
    cek();
    const t = setInterval(cek, 5 * 60e3);
    document.addEventListener('visibilitychange', cek);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', cek); };
  }, [router]);
  return <div className="segar" role="status">{ada && <button type="button" onClick={() => { setAda(false); router.refresh(); scrollTo({ top: 0 }); }}>Ada berita baru. Tampilkan</button>}</div>;
}
