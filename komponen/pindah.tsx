'use client';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LayarTunggu } from './tunggu';

const TUNDA = 450, LAMA = 12000;
type Keadaan = { tujuan: string; lama: boolean; putus: boolean } | null;

/** Layar tunggu sejak tautan ditekan sampai isi halaman barunya tampil. Perpindahan yang cepat tidak memunculkannya. */
export function Pindah() {
  const alamat = `${usePathname()}?${useSearchParams()}`, [k, setK] = useState<Keadaan>(null), jam = useRef<ReturnType<typeof setTimeout>[]>([]), pantau = useRef<ReturnType<typeof setInterval> | null>(null);
  const selesai = useRef(() => {
    jam.current.forEach(clearTimeout); jam.current = [];
    if (pantau.current) clearInterval(pantau.current);
    pantau.current = null;
    delete document.documentElement.dataset.pindah;
    setK(null);
  });

  /** Pengguna menutup layarnya, tetapi halamannya masih dimuat: tanda pindah tetap ada supaya layar milik loading.tsx tidak menggantikannya. */
  const sembunyi = useRef(() => { jam.current.forEach(clearTimeout); jam.current = []; setK(null); });

  useEffect(() => {
    const tekan = (e: MouseEvent) => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a?.href || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const u = new URL(a.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      selesai.current();
      // Layar tunggu milik loading.tsx disembunyikan, supaya tidak ada dua animasi.
      document.documentElement.dataset.pindah = '1';
      jam.current = [setTimeout(() => setK({ tujuan: u.href, lama: false, putus: !navigator.onLine }), TUNDA), setTimeout(() => setK({ tujuan: u.href, lama: true, putus: !navigator.onLine }), LAMA)];
    };
    const kunci = (e: KeyboardEvent) => { if (e.key === 'Escape') sembunyi.current(); };
    const jaringan = () => setK((x) => x && { ...x, putus: !navigator.onLine }), tutup = selesai.current;
    document.addEventListener('click', tekan, true);
    document.addEventListener('keydown', kunci);
    addEventListener('online', jaringan); addEventListener('offline', jaringan); addEventListener('pageshow', tutup);
    return () => { document.removeEventListener('click', tekan, true); document.removeEventListener('keydown', kunci); removeEventListener('online', jaringan); removeEventListener('offline', jaringan); removeEventListener('pageshow', tutup); tutup(); };
  }, []);

  // Alamat sudah berganti, tetapi isinya bisa masih berupa kerangka.
  useEffect(() => {
    if (!document.querySelector('.memuat')) { selesai.current(); return; }
    if (pantau.current) clearInterval(pantau.current);
    pantau.current = setInterval(() => { if (!document.querySelector('.memuat')) selesai.current(); }, 60);
  }, [alamat]);

  if (!k) return null;
  return (
    <div className="pindah">
      <LayarTunggu pesan={k.putus ? 'Jaringannya putus' : undefined}>
        {k.putus ? <p className="tg-k">Cek Wi-Fi atau data seluler Anda.</p> : k.lama && <p className="tg-k">Jaringannya lagi lambat. Masih dicoba.</p>}
        {(k.lama || k.putus) && <p className="tg-a"><button type="button" onClick={() => location.assign(k.tujuan)}>Muat ulang</button><button type="button" onClick={() => sembunyi.current()}>Tutup</button></p>}
      </LayarTunggu>
    </div>
  );
}
