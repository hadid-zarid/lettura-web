import { after } from 'next/server';
import { ambilFplTersimpan, ambilLagaTersimpan, ambilPengaturan, ambilRadar } from '@/lib/data';
import { segarkan } from '@/lib/tugas';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Tanpa kunci: paling sering satu kali per 10 menit untuk semua pengunjung, dan tidak menerima masukan apa pun. */
export async function POST() {
  // Data menu lain disiapkan lebih dulu, supaya klik pertama tidak menunggu.
  after(() => Promise.allSettled([ambilRadar(), ambilFplTersimpan(), ambilLagaTersimpan(), ambilPengaturan()]));
  try {
    return Response.json({ baru: await segarkan() });
  } catch (e) {
    console.error('segar', e);
    return Response.json({ baru: false }, { status: 500 });
  }
}
