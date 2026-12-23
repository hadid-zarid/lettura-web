import { segarkan } from '@/lib/tugas';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Tanpa kunci: paling sering satu kali per 10 menit untuk semua pengunjung, dan tidak menerima masukan apa pun. */
export async function POST() {
  try {
    return Response.json({ baru: await segarkan() });
  } catch (e) {
    console.error('segar', e);
    return Response.json({ baru: false }, { status: 500 });
  }
}
