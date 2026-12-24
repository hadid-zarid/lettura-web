import 'server-only';
import { cache } from 'react';
import type { Berita } from './baca';
import type { Fpl } from './fpl';
import type { Teratas } from './teratas';
import { ingat } from './ingat';
import { KOSONG, type DataLaga } from './laga';
import type { PemainLiga } from './pemain';
import { LIGA } from './klub';
import { susunRadar } from './radar';
import { buatIndeks, type Indeks } from './sebut';
import { basis } from './supabase';

export type BeritaDb = Berita & { id: number };
export type Saring = { klub?: string; liga?: string[]; timnas?: boolean; cedera?: boolean; transfer?: boolean; hari?: number; n?: number };

export const ambilBerita = (f: Saring = {}): Promise<BeritaDb[]> => ingat(`berita:${JSON.stringify(f)}`, () => bacaBerita(f));
async function bacaBerita(f: Saring): Promise<BeritaDb[]> {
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

/** Untuk Radar: rumor dan bantahannya, per seribu baris karena Supabase membatasi satu permintaan. */
export async function ambilBeritaSemua(hari: number): Promise<BeritaDb[]> {
  const dari = new Date(Date.now() - hari * 864e5).toISOString(), hasil: BeritaDb[] = [];
  // Empat bagian sekaligus: tiap permintaan ke Supabase makan seperempat detik.
  for (let i = 0; i < 12000; i += 4000) {
    const r = await Promise.all([0, 1, 2, 3].map((n) => basis().from('berita').select('id, tautan, judul, sumber, media, tier, bahasa, terbit, klub, liga, timnas, cedera, tahap, gambar').gte('terbit', dari).order('terbit', { ascending: false }).order('id').range(i + n * 1000, i + n * 1000 + 999)));
    for (const { data, error } of r) { if (error) throw new Error(error.message); hasil.push(...(data as BeritaDb[])); }
    if (r[3].data!.length < 1000) break;
  }
  return hasil;
}
export const ambilRadar = () => ingat('radar', async () => { const [b, { indeks }] = await Promise.all([ambilBeritaSemua(14), ambilIndeks()]); return { b, ...susunRadar(b, indeks) }; });

/** Berita penting dulu: umur dalam jam, ditambah 5 jam untuk tiap turunnya tier sumber. */
export const urutPenting = <T extends Berita>(a: T[]) => {
  const nilai = (b: T) => (Date.now() - Date.parse(b.terbit)) / 36e5 + (b.tier - 1) * 5;
  return a.slice().sort((x, y) => nilai(x) - nilai(y));
};

export const ambilFplTersimpan = cache(() => ingat('fpl', async (): Promise<{ isi: Fpl; diperbarui: string } | null> => {
  const { data, error } = await basis().from('simpanan').select('isi, diperbarui').eq('kunci', 'fpl').maybeSingle();
  if (error) throw new Error(error.message);
  return data as { isi: Fpl; diperbarui: string } | null;
}));

export const ambilTeratasTersimpan = cache(() => ingat('teratas', async (): Promise<Teratas | null> => {
  const { data, error } = await basis().from('simpanan').select('isi').eq('kunci', 'teratas').maybeSingle();
  if (error) throw new Error(error.message);
  return (data as { isi: Teratas } | null)?.isi ?? null;
}));

export const ambilLagaTersimpan = cache(() => ingat('laga', async (): Promise<DataLaga> => {
  const { data, error } = await basis().from('simpanan').select('isi').eq('kunci', 'laga').maybeSingle();
  if (error) throw new Error(error.message);
  return (data as { isi: DataLaga } | null)?.isi ?? KOSONG;
}));

export type Pengaturan = { id_tim: number | null; klub_pantau: string[] };
export const ambilPengaturan = () => ingat('pengaturan', bacaPengaturan);
/** Langsung dari basis data, untuk halaman yang mengubahnya. */
export async function bacaPengaturan(): Promise<Pengaturan> {
  const { data, error } = await basis().from('pengaturan').select('id_tim, klub_pantau').eq('id', 1).single();
  if (error) throw new Error(error.message);
  return data as Pengaturan;
}

export type Status = { sumber: string; dicoba: string; berhasil: string | null; jumlah: number; galat: string | null };
export type Log = { tugas: string; selesai: string; berhasil: boolean; catatan: string };
export const ambilStatus = () => ingat('status', bacaStatus);
async function bacaStatus() {
  const db = basis(), [s, l] = await Promise.all([
    db.from('sumber_status').select('sumber, dicoba, berhasil, jumlah, galat'),
    db.from('tugas_log').select('tugas, selesai, berhasil, catatan').order('selesai', { ascending: false }).limit(12),
  ]);
  if (s.error || l.error) throw new Error((s.error ?? l.error)!.message);
  return { sumber: s.data as Status[], log: l.data as Log[] };
}

/** Skuad berubah sekali sehari, jadi disimpan lima menit di memori server supaya pencarian tidak memuat ulang semuanya. */
const ingatan = new Map<string, { sampai: number; isi: PemainLiga[] }>();
export const lupakanPemain = () => ingatan.clear();
export async function ambilPemainLiga(liga: string[]): Promise<PemainLiga[]> {
  const kini = Date.now(), perlu = liga.filter((l) => (ingatan.get(l)?.sampai ?? 0) < kini);
  if (perlu.length) {
    const { data, error } = await basis().from('simpanan').select('kunci, isi').in('kunci', perlu.map((l) => `pemain:${l}`));
    if (error) throw new Error(error.message);
    for (const x of data as { kunci: string; isi: PemainLiga[] }[]) ingatan.set(x.kunci.slice(7), { sampai: kini + 3e5, isi: x.isi });
  }
  return liga.flatMap((l) => ingatan.get(l)?.isi ?? []);
}

/** Indeks nama dibangun ulang hanya bila data pemainnya berganti. */
let indeks: { sidik: unknown; isi: Indeks } | null = null;
export async function ambilIndeks(): Promise<{ semua: PemainLiga[]; indeks: Indeks }> {
  const semua = await ambilPemainLiga(Object.keys(LIGA)), sidik = [...ingatan.values()].map((v) => v.sampai).join();
  if (indeks?.sidik !== sidik) indeks = { sidik, isi: buatIndeks(semua) };
  return { semua, indeks: indeks.isi };
}

/** Berita tersimpan yang judulnya cocok dengan pola dari kataCari(). Hasilnya masih disaring dengan sebutan(). */
export async function ambilBeritaKata(kata: string[]): Promise<BeritaDb[]> {
  if (!kata.length) return [];
  const { data, error } = await basis().from('berita').select('id, tautan, judul, sumber, media, tier, bahasa, terbit, klub, liga, timnas, cedera, tahap, gambar')
    .or(kata.map((k) => `judul.imatch."${k}"`).join(',')).order('terbit', { ascending: false }).limit(400);
  if (error) throw new Error(error.message);
  return data as BeritaDb[];
}
