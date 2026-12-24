import type { Metadata } from 'next';
import { seo } from '@/lib/seo';
import { revalidatePath } from 'next/cache';
import { perbaruiIngatan } from '@/lib/ingat';
import { redirect } from 'next/navigation';
import { Band } from '@/komponen/ui';
import { bacaPengaturan } from '@/lib/data';
import { KLUB, KLUB_UTAMA, LIGA } from '@/lib/klub';
import { klienSesi, pemilikMasuk } from '@/lib/sesi';
import { basis } from '@/lib/supabase';
import { jalankanBerita, jalankanFpl, jalankanLaga, jalankanPemain } from '@/lib/tugas';

export const metadata: Metadata = seo({ judul: 'Pengaturan', uraian: 'Pengaturan pemilik.', jalur: '/pengaturan', indeks: false });
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function wajibPemilik() { if (!(await pemilikMasuk())) redirect('/masuk'); }

async function simpan(f: FormData) {
  'use server';
  await wajibPemilik();
  const t = String(f.get('id_tim') ?? '').trim();
  if (t && !/^[1-9]\d{0,8}$/.test(t)) redirect('/pengaturan?pesan=id');
  const klub_pantau = f.getAll('klub').map(String).filter((k) => Object.hasOwn(KLUB, k) && k !== KLUB_UTAMA).slice(0, 5);
  const { error } = await basis().from('pengaturan').update({ id_tim: t ? Number(t) : null, klub_pantau }).eq('id', 1);
  if (error) throw new Error(error.message);
  await perbaruiIngatan();
  revalidatePath('/', 'layout');
  redirect('/pengaturan?pesan=simpan');
}

async function ambil(f: FormData) {
  'use server';
  await wajibPemilik();
  let hasil = 'segar';
  try { const apa = f.get('apa'); await (apa === 'fpl' ? jalankanFpl(true) : apa === 'laga' ? jalankanLaga() : apa === 'pemain' ? jalankanPemain() : jalankanBerita()); } catch (e) { console.error(e); hasil = 'gagal'; }
  redirect(`/pengaturan?pesan=${hasil}`);
}

async function keluar() { 'use server'; await (await klienSesi()).auth.signOut(); redirect('/'); }

const PESAN: Record<string, string> = { simpan: 'Pengaturan disimpan.', id: 'ID tim harus berupa angka.', segar: 'Data terbaru sudah diambil.', gagal: 'Pengambilan data gagal. Alasannya ada di halaman Tentang.' };

export default async function HalamanPengaturan({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  await wajibPemilik();
  const [a, { pesan }] = await Promise.all([bacaPengaturan(), searchParams]);
  return (
    <Band>
      <h1 className="kepala1">Pengaturan</h1>
      {pesan && PESAN[pesan] && <p className="pesan" role="status">{PESAN[pesan]}</p>}
      <div className="g2">
        <form action={simpan} className="frm">
          <label>ID tim FPL<input name="id_tim" inputMode="numeric" pattern="[0-9]*" defaultValue={a.id_tim ?? ''} /></label>
          <label>Klub tambahan di Beranda (paling banyak 5)
            <select name="klub" multiple defaultValue={a.klub_pantau}>{Object.entries(LIGA).map(([l, n]) => <optgroup key={l} label={n}>{Object.entries(KLUB).filter(([k, v]) => v.liga === l && k !== KLUB_UTAMA).map(([k, v]) => <option key={k} value={k}>{v.nama}</option>)}</optgroup>)}</select>
          </label>
          <small>Tahan Ctrl (atau Cmd) untuk memilih lebih dari satu.</small>
          <button type="submit">Simpan</button>
        </form>
        <div>
          <h2>Ambil data sekarang</h2>
          <p>Biasanya berjalan sendiri. Pakai tombol ini setelah pemasangan, atau kalau datanya terlihat lama.</p>
          <form action={ambil} className="ctl"><button type="submit" name="apa" value="berita">Ambil berita</button><button type="submit" name="apa" value="laga">Ambil jadwal dan klasemen</button><button type="submit" name="apa" value="fpl">Ambil data FPL</button><button type="submit" name="apa" value="pemain">Ambil data pemain</button></form>
          <form action={keluar} className="ctl"><button type="submit">Keluar</button></form>
        </div>
      </div>
    </Band>
  );
}
