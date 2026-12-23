import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function klienSesi() {
  const kue = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => kue.getAll(),
      setAll: (a) => {
        // Halaman biasa tidak boleh menulis cookie; proxy.ts yang memperbaruinya.
        try { a.forEach(({ name, value, options }) => kue.set(name, value, options)); } catch {}
      },
    },
  });
}

export const emailPemilik = () => (process.env.EMAIL_PEMILIK ?? '').trim().toLowerCase();

export async function pemilikMasuk(): Promise<boolean> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY || !emailPemilik()) return false;
  const { data } = await (await klienSesi()).auth.getUser();
  return data.user?.email?.toLowerCase() === emailPemilik();
}
