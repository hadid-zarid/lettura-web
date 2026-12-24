import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/** Memperbarui sesi login, dan mengunci seluruh situs bila SITUS_TERKUNCI=1. */
export async function proxy(req: NextRequest) {
  const url = process.env.SUPABASE_URL, kunci = process.env.SUPABASE_PUBLISHABLE_KEY, pemilik = (process.env.EMAIL_PEMILIK ?? '').trim().toLowerCase();
  const terkunci = process.env.SITUS_TERKUNCI === '1';
  const keMasuk = () => NextResponse.redirect(new URL('/masuk', req.url));
  const diMasuk = req.nextUrl.pathname === '/masuk';
  if (!url || !kunci) return terkunci && !diMasuk ? keMasuk() : NextResponse.next();
  if (!terkunci && !req.cookies.getAll().some((c) => c.name.startsWith('sb-'))) return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const sb = createServerClient(url, kunci, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (a) => {
        a.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        a.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await sb.auth.getUser();
  const sah = !!pemilik && data.user?.email?.toLowerCase() === pemilik;
  return terkunci && !sah && !diMasuk ? keMasuk() : res;
}

export const config = { matcher: ['/((?!_next/|logo/|api/tugas/|icon.svg|favicon.ico|robots.txt|sitemap.xml|opengraph-image|google[a-z0-9]+\\.html).*)'] };
