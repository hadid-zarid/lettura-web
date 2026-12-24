import 'server-only';
import { ambilUmpan, KONTRAK, type Berita } from './baca';
import { ambilBluesky } from './bluesky';
import { ambilBeritaSemua, ambilIndeks, lupakanPemain } from './data';
import { ambilBeritaNama } from './detail';
import { ambilFpl, fotoPemain, perluSegar, type Fpl } from './fpl';
import { perbaruiIngatan } from './ingat';
import { ambilLaga, KOSONG, type DataLaga } from './laga';
import { klubDariFpl } from './klub';
import { ambilPemain, type PemainLiga } from './pemain';
import type { Riwayat } from './proyeksi';
import { SUMBER } from './sumber';
import { membantah, susunRadar } from './radar';
import { basis } from './supabase';
import { ambilTeratas } from './teratas';

const pesan = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 200);
function cek(r: { error: { message: string } | null }) { if (r.error) throw new Error(r.error.message); }

async function catat<T extends { catatan: string }>(tugas: string, kerja: () => Promise<T>): Promise<T> {
  const db = basis();
  try {
    const h = await kerja();
    await db.from('tugas_log').insert({ tugas, berhasil: true, catatan: h.catatan });
    if (tugas === 'pemain') lupakanPemain();
    await perbaruiIngatan();
    return h;
  } catch (e) {
    await db.from('tugas_log').insert({ tugas, berhasil: false, catatan: pesan(e) });
    throw e;
  }
}

/** Rumor terpanas dicari namanya di Google News, supaya jumlah medianya tidak bergantung pada RSS yang terdaftar saja. */
async function perkayaRumor(): Promise<number> {
  const { indeks } = await ambilIndeks(), { rumor } = susunRadar(await ambilBeritaSemua(10), indeks), antre = rumor.slice(0, 24), isi = new Map<string, Berita>(), batas = Date.now() - 14 * 864e5, selesai = Date.now() + 18000;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let r = antre.shift(); r && Date.now() < selesai; r = antre.shift()) {
      const a = await ambilBeritaNama(r.p, false, r.p.l.startsWith('idn') ? ['idn'] : [...new Set(['eng', r.p.l])]).catch(() => []);
      for (const b of a) if (Date.parse(b.terbit) > batas && (b.tahap > 0 || membantah(b.judul) || KONTRAK.test(b.judul))) isi.set(b.tautan, b);
    }
  }));
  const semua = [...isi.values()], db = basis();
  for (let i = 0; i < semua.length; i += 500) cek(await db.from('berita').upsert(semua.slice(i, i + 500), { onConflict: 'tautan' }));
  return semua.length;
}

export const jalankanBerita = () => catat('berita', async () => {
  const db = basis(), kini = new Date().toISOString();
  const hasil = await Promise.allSettled(SUMBER.map((s) => (s.id === 'bluesky' ? ambilBluesky() : ambilUmpan(s))));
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
  // Tambahan saja: kegagalannya tidak membatalkan berita yang sudah tersimpan.
  const tambahan = await perkayaRumor().catch((e) => { console.error('rumor', e); return 0; });
  return { catatan: `${berhasil.length} dari ${SUMBER.length} sumber, ${semua.length} berita, ${tambahan} berita rumor pemain` };
});

/** Skuad 1.000 manajer teratas cukup diambil lagi kalau ada GW baru, atau GW-nya tadi belum selesai. */
async function perbaruiTeratas(isi: Fpl): Promise<string> {
  const db = basis(), r = await db.from('simpanan').select('gw:isi->gw, usai:isi->usai').eq('kunci', 'teratas').maybeSingle();
  cek(r);
  const lama = r.data as { gw: number; usai: boolean } | null;
  if (!isi.gwTerakhir || (lama?.usai && lama.gw === isi.gwTerakhir)) return '';
  const t = await ambilTeratas(isi, 25000);
  cek(await db.from('simpanan').upsert({ kunci: 'teratas', isi: t, diperbarui: new Date().toISOString() }));
  return `, ${t.n} manajer teratas`;
}

export async function jalankanFpl(paksa = false): Promise<{ catatan: string }> {
  const db = basis(), r = await db.from('simpanan').select('diperbarui, deadline:isi->>deadline, ada:isi->>manajer').eq('kunci', 'fpl').maybeSingle();
  cek(r);
  const lama = r.data as { diperbarui: string; deadline: string | null; ada: string | null } | null;
  // `ada` kosong berarti datanya masih bentuk lama, sebelum fitur Lab dikembalikan.
  if (!paksa && lama?.ada && !perluSegar(lama.diperbarui, lama.deadline)) return { catatan: 'dilewati, data masih baru' };
  return catat('fpl', async () => {
    const [rw, ps] = await Promise.all([db.from('simpanan').select('isi').eq('kunci', 'riwayat').maybeSingle(), db.from('simpanan').select('pasar:isi->pasar').eq('kunci', 'fpl').maybeSingle()]);
    cek(rw); cek(ps);
    const { isi, riwayat } = await ambilFpl((rw.data as { isi: Riwayat } | null)?.isi, (ps.data as { pasar: Fpl['pasar'] | null } | null)?.pasar ?? {}), diperbarui = new Date().toISOString();
    cek(await db.from('simpanan').upsert([{ kunci: 'riwayat', isi: riwayat, diperbarui }, { kunci: 'fpl', isi, diperbarui }]));
    const atas = await perbaruiTeratas(isi).catch((e) => { console.error('teratas', e); return ', 1.000 teratas gagal diambil'; });
    return { catatan: `${isi.pemain.length} pemain, proyeksi GW${isi.gw ?? '-'} dari ${Object.keys(riwayat).length} pekan, ${Object.keys(isi.pasar ?? {}).length} laga dengan odds${atas}` };
  });
}

export const jalankanLaga = () => catat('laga', async () => {
  const db = basis(), r = await db.from('simpanan').select('isi').eq('kunci', 'laga').maybeSingle();
  cek(r);
  const { isi, gagal } = await ambilLaga((r.data as { isi: DataLaga } | null)?.isi ?? KOSONG);
  cek(await db.from('simpanan').upsert({ kunci: 'laga', isi, diperbarui: new Date().toISOString() }));
  return { catatan: `${Object.keys(isi.klasemen).length} klasemen, ${isi.laga.length} laga${gagal ? `, ${gagal} permintaan gagal` : ''}` };
});

/** Satu baris simpanan per liga ('pemain:eng', dan seterusnya), supaya halaman satu liga tidak memuat semuanya. */
export const jalankanPemain = () => catat('pemain', async () => {
  const db = basis(), [r, f] = await Promise.all([db.from('simpanan').select('kunci, isi').like('kunci', 'pemain:%'), db.from('simpanan').select('isi').eq('kunci', 'fpl').maybeSingle()]);
  cek(r); cek(f);
  const lama = Object.fromEntries((r.data as { kunci: string; isi: PemainLiga[] }[]).map((x) => [x.kunci.slice(7), x.isi]));
  const foto = ((f.data as { isi: Fpl } | null)?.isi.pemain ?? []).flatMap((p) => { const k = klubDariFpl(p.t); return k ? [{ n: p.n, k, foto: fotoPemain(p) }] : []; });
  const { isi, gagal } = await ambilPemain(lama, foto), diperbarui = new Date().toISOString(), ada = Object.entries(isi).filter(([, a]) => a.length);
  if (!ada.length) throw new Error('Tidak ada skuad yang terbaca.');
  cek(await db.from('simpanan').upsert(ada.map(([l, a]) => ({ kunci: `pemain:${l}`, isi: a, diperbarui }))));
  const semua = ada.flatMap(([, a]) => a);
  return { catatan: `${semua.length} pemain dari ${new Set(semua.map((p) => p.k)).size} klub${gagal.length ? `, gagal: ${gagal.slice(0, 6).join(', ')}` : ''}` };
});

const BASI: [string, number, () => Promise<unknown>][] = [['berita', 10, jalankanBerita], ['laga', 30, jalankanLaga], ['pemain', 24 * 60, jalankanPemain]];
let berjalan: Promise<boolean> | null = null;
/** Menjalankan tugas yang datanya sudah basi. Percobaan yang gagal ikut dihitung, supaya sumber yang rusak tidak dipanggil terus. */
export function segarkan(): Promise<boolean> {
  return (berjalan ??= (async () => {
    const db = basis(), akhir = await Promise.all(BASI.map(async ([t]) => {
      const r = await db.from('tugas_log').select('selesai').eq('tugas', t).order('selesai', { ascending: false }).limit(1).maybeSingle();
      cek(r);
      return Date.parse((r.data as { selesai: string } | null)?.selesai ?? '') || 0;
    }));
    const kerja = BASI.filter(([, menit], i) => Date.now() - akhir[i] > menit * 60e3);
    if (!kerja.length) return false;
    const hasil = await Promise.allSettled([...kerja.map(([, , f]) => f()), jalankanFpl()]);
    return kerja[0][0] === 'berita' && hasil[0].status === 'fulfilled';
  })().finally(() => { berjalan = null; }));
}
