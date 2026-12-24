import assert from 'node:assert/strict';
import test from 'node:test';
import type { Fpl, Pemain } from '../lib/fpl.ts';
import { golHarapan, kekuatanTim, kesiapan, proyeksikan, urutLettura, type Catatan, type Riwayat } from '../lib/proyeksi.ts';

test('aturan 10+: selisih di bawah 0,3 dianggap seri', () => {
  const a = { n: 'A', ep: 5.5, p10: 12 }, b = { n: 'B', ep: 5.25, p10: 18 }, c = { n: 'C', ep: 5.1, p10: 30 };
  assert.deepEqual(urutLettura([a, b, c]).map((x) => x.n), ['B', 'A', 'C']);
  assert.equal(urutLettura([a, b])[0].n, 'B');
  assert.equal(urutLettura([a, c])[0].n, 'A'); // 0,4 poin bukan seri, walau peluang 10+ C lebih besar
  assert.equal(urutLettura([{ n: 'X', ep: 5.3, p10: 1 }, { n: 'Y', ep: 5, p10: 50 }])[0].n, 'X'); // tepat 0,3 bukan seri
});

test('kesiapan membaca kabar cedera', () => {
  const kini = Date.UTC(2026, 11, 23), k = (status: string, peluang: number | null, kabar: string, i: number, ko: string) => kesiapan({ status, peluang, kabar }, i, ko, kini);
  assert.equal(k('a', null, '', 0, '2026-12-27T19:00:00Z'), 1);
  assert.equal(k('i', 0, 'Thigh injury - Expected back 30 Dec', 0, '2026-12-27T19:00:00Z'), 0);
  assert.equal(k('i', 0, 'Thigh injury - Expected back 30 Dec', 1, '2027-01-01T15:00:00Z'), 0.55);
  assert.equal(k('i', 0, 'Knee injury - Expected back 10 Jan', 1, '2027-01-02T15:00:00Z'), 0); // menyeberang tahun
  assert.equal(k('d', 75, 'Knock - 75% chance of playing', 0, '2026-12-27T19:00:00Z'), 0.75);
  assert.equal(k('u', 0, 'Joined another club', 3, '2027-01-20T19:00:00Z'), 0);
});

const pemain = (id: number, t: string, pos: number, lain: Partial<Pemain> = {}): Pemain => ({ id, n: `P${id}`, t, pos, harga: 5, hargaAwal: 5, ep: 0, epFpl: 0, xp: [], p10: 0, zonk: 0, main: 0, alasan: [], rinci: [], siap: [], akhir: [], luck: 0, xgi6: 0, gi6: 0, kuning: 0, penalti: false, masuk: 0, keluar: 0, ubahHarga: 0, kabarPada: null, form: 0, poin: 0, menit: 0, kode: id, milik: 0, status: 'a', peluang: null, kabar: '', xgi90: 0, ...lain });
function contoh(): { d: Fpl; r: Riwayat } {
  const semua: Pemain[] = [], tim = ['A', 'B', 'C', 'D'];
  tim.forEach((t, k) => { for (let i = 0; i < 14; i++) semua.push(pemain(k * 20 + i + 1, t, i < 2 ? 1 : i < 6 ? 2 : i < 11 ? 3 : 4)); });
  const laga = [], r: Riwayat = {};
  for (let g = 1; g <= 8; g++) {
    laga.push({ gw: g, h: 'A', a: 'B', sh: 3, sa: 0, ko: null, usai: true, fh: 2, fa: 4 }, { gw: g, h: 'C', a: 'D', sh: 1, sa: 1, ko: null, usai: true, fh: 3, fa: 3 });
    // Tim A (id 1–14) menciptakan 3 xG, sisanya sedikit. Kiper cadangan dan dua pemain terakhir tidak bermain.
    r[g] = { final: true, maks: 80, p: Object.fromEntries(semua.filter((p) => ![2, 13, 14].includes(p.id % 20)).map((p) => [p.id, [90, 1, p.pos === 1 ? 0 : p.t === 'A' ? 0.3 : p.t === 'B' ? 0.03 : 0.1, 0.05, 0, 0, 0, 0, 12, 0, 5, 0, 1, 2] as Catatan])) };
  }
  laga.push({ gw: 9, h: 'A', a: 'B', sh: null, sa: null, ko: null, usai: false, fh: 2, fa: 4 });
  return { d: { gw: 9, deadline: null, gwTerakhir: 8, tim: { A: 'A', B: 'B', C: 'C', D: 'D' }, kode: {}, golTim: {}, golLalu: {}, prediksi: [], studi: null, rata: {}, manajer: 0, chip: [], pemain: semua, laga }, r };
}

test('tim kuat diharapkan mencetak lebih banyak gol, dan pekan libur bernilai nol', () => {
  const { d, r } = contoh(), [a, b] = golHarapan(kekuatanTim(d, r, 9), 'A', 'B');
  assert.ok(a > 2 && b < 1, `${a} ${b}`);
  const P = proyeksikan(d, r, 9, 1, { ulang: 1000 });
  assert.ok(P.get(5)!.xp[0] > P.get(25)!.xp[0]); // bek A di atas bek B
  assert.equal(P.get(45)!.xp[0], 0); // tim C tidak bermain di GW9
  assert.ok(P.get(1)!.main > 90 && P.get(2)!.main < 20); // kiper utama dan cadangan
  assert.deepEqual([...P], [...proyeksikan(d, r, 9, 1, { ulang: 1000 })]); // hasilnya tetap bila datanya sama
});

test('proyeksi tidak mengintip pekan yang sedang diuji, dan pemain absen bernilai nol', () => {
  const { d, r } = contoh(), sebelum = proyeksikan(d, r, 5, 1, { ulang: 400 });
  for (const g of [5, 6, 7, 8]) r[g].p = {};
  assert.deepEqual([...proyeksikan(d, r, 5, 1, { ulang: 400 })], [...sebelum]);
  d.pemain[4] = { ...d.pemain[4], status: 'i', peluang: 0, kabar: 'Knee injury - Unknown return date' };
  assert.equal(proyeksikan(d, r, 5, 1, { ulang: 400 }).get(5)!.xp[0], 0);
});
