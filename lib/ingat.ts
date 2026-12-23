/** Ingatan server. Data yang agak lama langsung dipakai sambil yang baru diambil di belakang, supaya pindah halaman tidak menunggu basis data. */
type Isi = { nilai: unknown; pada: number; dipakai: number; ambil: () => Promise<unknown>; jalan: Promise<unknown> | null };
const SEGAR = 60e3, BATAS = 10 * 60e3, MUAT = 80;
const gudang = new Map<string, Isi>();

function muat(kunci: string, i: Isi): Promise<unknown> {
  return (i.jalan ??= i.ambil().then((nilai) => { i.nilai = nilai; i.pada = Date.now(); return nilai; }, (e) => { if (!i.pada) gudang.delete(kunci); throw e; }).finally(() => { i.jalan = null; }));
}

export async function ingat<T>(kunci: string, ambil: () => Promise<T>): Promise<T> {
  const kini = Date.now();
  let i = gudang.get(kunci);
  if (!i) {
    if (gudang.size >= MUAT) gudang.delete([...gudang].sort((a, b) => a[1].dipakai - b[1].dipakai)[0][0]);
    gudang.set(kunci, (i = { nilai: undefined, pada: 0, dipakai: kini, ambil, jalan: null }));
  }
  i.dipakai = kini; i.ambil = ambil;
  const umur = kini - i.pada;
  if (umur > BATAS) return (await muat(kunci, i)) as T;
  if (umur > SEGAR) muat(kunci, i).catch((e) => console.error('ingatan', kunci, e));
  return i.nilai as T;
}

/** Setelah tugas selesai: yang baru dipakai diambil ulang, sisanya dilupakan. */
export async function perbaruiIngatan(): Promise<void> {
  const kini = Date.now();
  await Promise.allSettled([...gudang].map(async ([k, i]) => {
    if (kini - i.dipakai > BATAS) { gudang.delete(k); return; }
    // Permintaan yang sudah berjalan bisa membawa data sebelum tugas selesai.
    if (i.jalan) await i.jalan.catch(() => {});
    await muat(k, i);
  }));
}
export const lupakan = () => gudang.clear();
