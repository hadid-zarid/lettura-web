import { createHash, timingSafeEqual } from 'node:crypto';
import { jalankanBerita, jalankanFpl, jalankanLaga, jalankanPemain } from '@/lib/tugas';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const sidik = (s: string) => createHash('sha256').update(s).digest();

export async function POST(req: Request, { params }: { params: Promise<{ nama: string }> }) {
  const kunci = process.env.KUNCI_TUGAS ?? '';
  const kirim = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '');
  if (kunci.length < 20 || !timingSafeEqual(sidik(kunci), sidik(kirim))) return Response.json({ galat: 'Kunci tidak cocok.' }, { status: 401 });
  const { nama } = await params;
  const kerja = nama === 'berita' ? jalankanBerita : nama === 'laga' ? jalankanLaga : nama === 'pemain' ? jalankanPemain : nama === 'fpl' ? () => jalankanFpl() : null;
  if (!kerja) return Response.json({ galat: 'Tugas tidak dikenal.' }, { status: 404 });
  try {
    return Response.json(await kerja());
  } catch (e) {
    console.error(nama, e);
    return Response.json({ galat: 'Tugas gagal. Lihat halaman Tentang.' }, { status: 500 });
  }
}
