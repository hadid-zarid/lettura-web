'use client';
import { useCallback, useState, type ReactNode } from 'react';

type P = { src?: string | null; alt?: string; w: number; h: number; className?: string; utama?: boolean; ganti?: ReactNode };

/** Gambar dari situs lain bisa hilang kapan saja. Kalau gagal, yang tampil adalah penggantinya, bukan ikon rusak. */
export function Gambar({ src, alt = '', w, h, className, utama, ganti = null }: P) {
  const [rusak, setRusak] = useState<string | null>(null);
  const cek = useCallback((e: HTMLImageElement | null) => { if (e && e.complete && !e.naturalWidth && src) setRusak(src); }, [src]);
  if (!src || rusak === src) return <>{ganti}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={cek} src={src} alt={alt} width={w} height={h} className={className} loading={utama ? 'eager' : 'lazy'} fetchPriority={utama ? 'high' : undefined} decoding="async" referrerPolicy="no-referrer" onError={() => setRusak(src)} />;
}
