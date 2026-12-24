import type { Metadata } from 'next';
import { seo } from '@/lib/seo';
import { redirect } from 'next/navigation';
import { Band } from '@/komponen/ui';
import { emailPemilik, klienSesi, pemilikMasuk } from '@/lib/sesi';

export const metadata: Metadata = seo({ judul: 'Masuk', uraian: 'Halaman masuk pemilik.', jalur: '/masuk', indeks: false });
export const dynamic = 'force-dynamic';

async function masuk(f: FormData) {
  'use server';
  const email = String(f.get('email') ?? '').trim().toLowerCase(), password = String(f.get('sandi') ?? '');
  if (!emailPemilik() || email !== emailPemilik()) redirect('/masuk?gagal=1');
  const { error } = await (await klienSesi()).auth.signInWithPassword({ email, password });
  redirect(error ? '/masuk?gagal=1' : '/pengaturan');
}

export default async function Masuk({ searchParams }: { searchParams: Promise<{ gagal?: string }> }) {
  if (await pemilikMasuk()) redirect('/pengaturan');
  const { gagal } = await searchParams;
  return (
    <Band>
      <h1 className="kepala1">Masuk</h1>
      <form action={masuk} className="frm">
        {gagal && <p className="pesan" role="alert">Email atau kata sandi salah.</p>}
        <label>Email<input type="email" name="email" autoComplete="username" required /></label>
        <label>Kata sandi<input type="password" name="sandi" autoComplete="current-password" required /></label>
        <button type="submit">Masuk</button>
      </form>
    </Band>
  );
}
