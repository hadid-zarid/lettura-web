import 'server-only';
import { createClient } from '@supabase/supabase-js';

export const siap = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);

/** Klien dengan kunci rahasia. Hanya untuk server: melewati RLS. */
export function basis() {
  if (!siap()) throw new Error('SUPABASE_URL atau SUPABASE_SECRET_KEY belum diisi.');
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}
