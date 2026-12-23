import 'server-only';
import { cache } from 'react';
import type { Berita } from './baca';
import type { Fpl } from './fpl';
import { KOSONG, type DataLaga } from './laga';
import { basis } from './supabase';

export type BeritaDb = Berita & { id: number };
export type Saring = { klub?: string; liga?: string[]; timnas?: boolean; cedera?: boolean; transfer?: boolean; hari?: number; n?: number };

export async function ambilBerita(f: Saring = {}): Promise<BeritaDb[]> {
  let q = basis().from('berita').select('id, tautan, judul, sumber, media, tier, bahasa, terbit, klub, liga, timnas, cedera, tahap, gambar')
    .gte('terbit', new Date(Date.now() - (f.hari ?? 7) * 864e5).toISOString());
  if (f.klub) q = q.contains('klub', [f.klub]);
  if (f.liga) q = q.overlaps('liga', f.liga);
  if (f.timnas) q = q.eq('timnas', true);
  if (f.cedera) q = q.eq('cedera', true);
  if (f.transfer) q = q.gt('tahap', 0);
  const { data, error } = await q.order('terbit', { ascending: false }).limit(f.n ?? 200);
  if (error) throw new Error(error.message);
  return data as BeritaDb[];
}

/** Berita penting dulu: umur dalam jam, ditambah 5 jam untuk tiap turunnya tier sumber. */
export const urutPenting = <T extends Berita>(a: T[]) => {
  const nilai = (b: T) => (Date.now() - Date.parse(b.terbit)) / 36e5 + (b.tier - 1) * 5;
  return a.slice().sort((x, y) => nilai(x) - nilai(y));
};

export const ambilFplTersimpan = cache(async (): Promise<{ isi: Fpl; diperbarui: string } | null> => {
  const { data, error } = await basis().from('simpanan').select('isi, diperbarui').eq('kunci', 'fpl').maybeSingle();
  if (error) throw new Error(error.message);
  return data as { isi: Fpl; diperbarui: string } | null;
});

export const ambilLagaTersimpan = cache(async (): Promise<DataLaga> => {
  const { data, error } = await basis().from('simpanan').select('isi').eq('kunci', 'laga').maybeSingle();
  if (error) throw new Error(error.message);
  return (data as { isi: DataLaga } | null)?.isi ?? KOSONG;
});

export type Pengaturan = { id_tim: number | null; klub_pantau: string[] };
export async function ambilPengaturan(): Promise<Pengaturan> {
  const { data, error } = await basis().from('pengaturan').select('id_tim, klub_pantau').eq('id', 1).single();
  if (error) throw new Error(error.message);
  return data as Pengaturan;
}

export type Status = { sumber: string; dicoba: string; berhasil: string | null; jumlah: number; galat: string | null };
export type Log = { tugas: string; selesai: string; berhasil: boolean; catatan: string };
export async function ambilStatus() {
  const db = basis(), [s, l] = await Promise.all([
    db.from('sumber_status').select('sumber, dicoba, berhasil, jumlah, galat'),
    db.from('tugas_log').select('tugas, selesai, berhasil, catatan').order('selesai', { ascending: false }).limit(12),
  ]);
  if (s.error || l.error) throw new Error((s.error ?? l.error)!.message);
  return { sumber: s.data as Status[], log: l.data as Log[] };
}
