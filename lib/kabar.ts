import type { Fpl, Pemain } from './fpl.ts';

const TUBUH: Record<string, string> = { Hamstring: 'hamstring', Knee: 'lutut', Ankle: 'pergelangan kaki', Thigh: 'paha', Calf: 'betis', Groin: 'pangkal paha', Back: 'punggung', Shoulder: 'bahu', Foot: 'kaki', Hip: 'pinggul', Head: 'kepala', Achilles: 'tendon Achilles', Wrist: 'pergelangan tangan', Arm: 'lengan', Hand: 'tangan', Leg: 'kaki', Toe: 'jari kaki', Rib: 'rusuk', Neck: 'leher', Finger: 'jari tangan', Elbow: 'siku', Heel: 'tumit', Eye: 'mata', Chest: 'dada', Quad: 'paha depan', Shin: 'tulang kering' };
const BULAN: Record<string, string> = { Jan: 'Januari', Feb: 'Februari', Mar: 'Maret', Apr: 'April', May: 'Mei', Jun: 'Juni', Jul: 'Juli', Aug: 'Agustus', Sep: 'September', Oct: 'Oktober', Nov: 'November', Dec: 'Desember' };
/** Kabar cedera FPL dalam bahasa Indonesia. Kalimat yang tidak dikenal dibiarkan apa adanya. */
export function kabarId(s: string): string {
  return s.replace(/^(\w+) injury/, (m, b) => (TUBUH[b] ? `Cedera ${TUBUH[b]}` : m)).replace(/^Unspecified injury/, 'Cedera (tidak dirinci)').replace(/^Illness/, 'Sakit').replace(/^Knock/, 'Benturan')
    .replace(/^(Lack of match fitness|Match fitness)/, 'Belum bugar').replace(/^Personal reasons/, 'Alasan pribadi').replace(/^Concussion/, 'Gegar otak').replace(/^Muscle (problem|injury)/, 'Masalah otot')
    .replace(/(\d+)% chance of playing/, 'peluang main $1%').replace(/Expected back (\d+) (\w{3})\b/, (_, d, b) => `diperkirakan kembali ${d} ${BULAN[b] ?? b}`).replace(/Unknown return date/, 'belum tahu kapan kembali')
    .replace(/^Suspended until (\d+) (\w{3})\b/, (_, d, b) => `Larangan main sampai ${d} ${BULAN[b] ?? b}`).replace(/^Suspended for (\d+) match(es)?/, 'Larangan main $1 laga')
    .replace(/^Has joined (.+) (permanently|on loan)/, (_, c, k) => `Pindah ke ${c}${k === 'on loan' ? ' (pinjaman)' : ''}`).replace(/^Left the club/, 'Sudah meninggalkan klub').replace(/^On loan at/, 'Dipinjamkan ke').replace(/^Not included in .* squad/, 'Tidak didaftarkan');
}
/** Lima kuning sampai GW19 berarti absen satu laga, sepuluh sampai GW32 berarti dua laga. Di sini: yang kurang satu kartu lagi. */
export function ambangKartu(d: Fpl): { p: Pemain; batas: number }[] {
  const gw = d.gw ?? 39;
  return d.pemain.flatMap((p) => (gw <= 19 && p.kuning === 4 ? [{ p, batas: 19 }] : gw <= 32 && p.kuning === 9 ? [{ p, batas: 32 }] : [])).filter((x) => !'un'.includes(x.p.status)).sort((a, b) => b.p.milik - a.p.milik);
}
