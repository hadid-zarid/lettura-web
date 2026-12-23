import 'server-only';
import { ambilUmpan } from './baca';
import { ambilFpl, perluSegar } from './fpl';
import { ambilLaga, KOSONG, type DataLaga } from './laga';
import type { Riwayat } from './proyeksi';
import { SUMBER } from './sumber';
import { basis } from './supabase';

const pesan = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 200);
function cek(r: { error: { message: string } | null }) { if (r.error) throw new Error(r.error.message); }

async function catat<T extends { catatan: string }>(tugas: string, kerja: () => Promise<T>): Promise<T> {
  const db = basis();
  try {
    const h = await kerja();
    await db.from('tugas_log').insert({ tugas, berhasil: true, catatan: h.catatan });
    return h;
  } catch (e) {
    await db.from('tugas_log').insert({ tugas, berhasil: false, catatan: pesan(e) });
    throw e;
  }
}

export const jalankanBerita = () => catat('berita', async () => {
  const db = basis(), kini = new Date().toISOString();
  const hasil = await Promise.allSettled(SUMBER.map(ambilUmpan));
  const unik = new Map(hasil.flatMap((h) => (h.status === 'fulfilled' ? h.value : [])).map((b) => [b.tautan, b]));
  const semua = [...unik.values()];
  // Digabung ulang tiap kali, supaya perbaikan aturan baca ikut berlaku untuk berita yang masih ada di RSS.
  for (let i = 0; i < semua.length; i += 500) cek(await db.from('berita').upsert(semua.slice(i, i + 500), { onConflict: 'tautan' }));

  const berhasil = SUMBER.flatMap((s, i) => { const h = hasil[i]; return h.status === 'fulfilled' ? [{ sumber: s.id, dicoba: kini, berhasil: kini, jumlah: h.value.length, galat: null }] : []; });
  // Kolom berhasil sengaja tidak dikirim untuk yang gagal, supaya waktu sukses terakhirnya tetap tersimpan.
  const gagal = SUMBER.flatMap((s, i) => { const h = hasil[i]; return h.status === 'rejected' ? [{ sumber: s.id, dicoba: kini, jumlah: 0, galat: pesan(h.reason) }] : []; });
  if (berhasil.length) cek(await db.from('sumber_status').upsert(berhasil));
  if (gagal.length) cek(await db.from('sumber_status').upsert(gagal));

  const lama = (hari: number) => new Date(Date.now() - hari * 864e5).toISOString();
  cek(await db.from('berita').delete().lt('terbit', lama(45)));
  cek(await db.from('tugas_log').delete().lt('selesai', lama(30)));
  if (!berhasil.length) throw new Error('Tidak ada sumber yang terbaca.');
  return { catatan: `${berhasil.length} dari ${SUMBER.length} sumber, ${semua.length} berita` };
});

export async function jalankanFpl(paksa = false): Promise<{ catatan: string }> {
  const db = basis(), r = await db.from('simpanan').select('diperbarui, deadline:isi->>deadline').eq('kunci', 'fpl').maybeSingle();
  cek(r);
  const lama = r.data as { diperbarui: string; deadline: string | null } | null;
  if (!paksa && lama && !perluSegar(lama.diperbarui, lama.deadline)) return { catatan: 'dilewati, data masih baru' };
  return catat('fpl', async () => {
    const rw = await db.from('simpanan').select('isi').eq('kunci', 'riwayat').maybeSingle();
    cek(rw);
    const { isi, riwayat } = await ambilFpl((rw.data as { isi: Riwayat } | null)?.isi), diperbarui = new Date().toISOString();
    cek(await db.from('simpanan').upsert([{ kunci: 'riwayat', isi: riwayat, diperbarui }, { kunci: 'fpl', isi, diperbarui }]));
    return { catatan: `${isi.pemain.length} pemain, proyeksi GW${isi.gw ?? '-'} dari ${Object.keys(riwayat).length} pekan` };
  });
}

export const jalankanLaga = () => catat('laga', async () => {
  const db = basis(), r = await db.from('simpanan').select('isi').eq('kunci', 'laga').maybeSingle();
  cek(r);
  const { isi, gagal } = await ambilLaga((r.data as { isi: DataLaga } | null)?.isi ?? KOSONG);
  cek(await db.from('simpanan').upsert({ kunci: 'laga', isi, diperbarui: new Date().toISOString() }));
  return { catatan: `${Object.keys(isi.klasemen).length} klasemen, ${isi.laga.length} laga${gagal ? `, ${gagal} permintaan gagal` : ''}` };
});
