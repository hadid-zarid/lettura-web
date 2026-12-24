import assert from 'node:assert/strict';
import test from 'node:test';
import { hargaJual, transferGratis, type Fpl, type Pemain } from '../lib/fpl.ts';
import { ambangKartu, kabarId } from '../lib/kabar.ts';
import { golDariOdds } from '../lib/pasar.ts';
import { golHarapan, golLaga, type Kekuatan } from '../lib/proyeksi.ts';
import { aset, cariTransfer, chipTersisa, jalur, nilaiSkuad, normal, saran, skuadTerbaik, susunan } from '../lib/saran.ts';
import { rangkum } from '../lib/teratas.ts';

const orang = (id: number, t: string, pos: number, harga: number, ep: number, lain: Partial<Pemain> = {}): Pemain => ({ id, n: `P${id}`, t, pos, harga, hargaAwal: harga, ep, epFpl: 0, xp: Array(6).fill(ep), p10: ep, zonk: 40, main: 90, alasan: [], rinci: [], siap: [], akhir: [], luck: 0, xgi6: 0, gi6: 0, kuning: 0, penalti: false, masuk: 0, keluar: 0, ubahHarga: 0, kabarPada: null, form: 0, poin: 0, menit: 0, kode: id, milik: 0, status: 'a', peluang: null, kabar: '', xgi90: 0, ...lain });
const CHIP = [{ nama: 'freehit', mulai: 2, sampai: 19 }, { nama: 'bboost', mulai: 1, sampai: 19 }, { nama: '3xc', mulai: 1, sampai: 19 }, { nama: 'wildcard', mulai: 2, sampai: 19 }, { nama: 'freehit', mulai: 20, sampai: 38 }];
/** Delapan klub, tiap klub: 1 kiper, 3 bek, 3 gelandang, 2 penyerang. Makin mahal makin bagus. */
function dunia(): Fpl {
  let a = 7; const acak = () => (a = (a * 48271) % 2147483647) / 2147483647;
  const pemain: Pemain[] = []; let id = 1;
  for (const t of 'ABCDEFGH') for (const [pos, n] of [[1, 1], [2, 3], [3, 3], [4, 2]]) for (let i = 0; i < n; i++) { const m = acak(); pemain.push(orang(id++, t, pos, Math.round((4 + m * 5) * 10) / 10, Math.round((1.5 + m * 3 + acak() * 1.5) * 100) / 100)); }
  return { gw: 17, deadline: null, gwTerakhir: 16, tim: Object.fromEntries([...'ABCDEFGH'].map((t) => [t, t])), kode: {}, pemain, laga: [], golTim: {}, golLalu: {}, prediksi: [], studi: null, rata: { 15: 50, 16: 50 }, manajer: 0, chip: CHIP };
}
const sah = (s: Pemain[]) => { assert.equal(new Set(s.map((p) => p.id)).size, 15); assert.deepEqual([1, 2, 3, 4].map((q) => s.filter((p) => p.pos === q).length), [2, 5, 5, 3]); for (const t of 'ABCDEFGH') assert.ok(s.filter((p) => p.t === t).length <= 3, t); };

test('odds menjadi perkiraan gol: favorit lebih banyak, jumlahnya mengikuti over/under', () => {
  const g = golDariOdds({ h: 380, d: 320, a: -185, ou: 2.5, over: -170, under: 130 })!;
  assert.ok(Math.abs(g[1] - 2.1) < 0.15 && Math.abs(g[0] - 1.0) < 0.15, String(g));
  const s = golDariOdds({ h: 150, d: 240, a: 150, ou: 2.5, over: -110, under: -110 })!;
  assert.ok(Math.abs(s[0] - s[1]) < 0.02 && Math.abs(s[0] + s[1] - 2.67) < 0.05, String(s));
  assert.equal(golDariOdds({ h: undefined as unknown as number, d: 240, a: 150, ou: 2.5, over: -110, under: -110 }), null);
});
test('gol satu laga berada di antara hitungan sendiri dan odds, dan tetap jalan tanpa odds', () => {
  const K = { kandang: 1, tandang: 1, serang: { A: 1, B: 1.2 }, bertahan: { A: 1, B: 1 } } as Kekuatan, s = golHarapan(K, 'A', 'B');
  assert.deepEqual(golLaga(K, {}, 'A', 'B'), s);
  const g = golLaga(K, { pasar: { AB: [1, 2.2] } }, 'A', 'B');
  assert.ok(g[1] > s[1] && g[1] < 2.2);
});
test('susunan mematuhi formasi dan sama dengan hitungan cepatnya', () => {
  const d = dunia(), s = skuadTerbaik(d, 100, 0)!, u = susunan(s.semua);
  assert.equal(u.xi.length, 11); assert.equal(u.cadangan.length, 4);
  const n = (q: number) => u.xi.filter((p) => p.pos === q).length;
  assert.ok(n(1) === 1 && n(2) >= 3 && n(3) >= 2 && n(4) >= 1);
  assert.ok(Math.abs(u.xp + u.kapten - nilaiSkuad(s.semua, 0, 1)) < 1e-9);
});
test('skuad terbaik: sah, sesuai dana, dan tidak ada satu pertukaran pun yang lebih baik', () => {
  const d = dunia(), s = skuadTerbaik(d, 85, 0)!;
  sah(s.semua); assert.ok(s.harga <= 85);
  const dasar = nilaiSkuad(s.semua, 0, 1);
  for (const o of s.semua) for (const p of d.pemain) if (p.pos === o.pos && !s.semua.includes(p) && s.harga - o.harga + p.harga <= 85) { const t = s.semua.map((x) => (x === o ? p : x)); if (t.filter((x) => x.t === p.t).length <= 3) assert.ok(nilaiSkuad(t, 0, 1) <= dasar + 0.11, `${o.n} ke ${p.n}`); }
  assert.equal(skuadTerbaik(d, 30, 0), null);
});
/** Skuad biasa saja: lima belas pemain sah yang murah. */
function tim(d: Fpl) { const s = skuadTerbaik(d, 78, 0)!, u = susunan(s.semua); return { xi: u.xi, cadangan: u.cadangan, bank: 1.5, jual: Object.fromEntries(s.semua.map((p) => [p.id, p.harga])), ft: 1, chip: [{ nama: 'wildcard', gw: 3 }, { nama: '3xc', gw: 16 }], semua: s.semua }; }
test('transfer: terjangkau, paling banyak tiga per klub, dan untungnya benar', () => {
  const d = dunia(), s = tim(d), { tunggal, ganda } = cariTransfer(d, s.semua, s.jual, s.bank);
  assert.ok(tunggal.length && ganda.length);
  for (const g of [...tunggal.slice(0, 20), ...ganda]) {
    const t = s.semua.map((p) => { const i = g.keluar.indexOf(p); return i < 0 ? p : g.masuk[i]; });
    sah(t); assert.ok(g.masuk.reduce((j, p) => j + p.harga, 0) <= g.keluar.reduce((j, p) => j + p.harga, 0) + s.bank + 1e-6);
    assert.ok(Math.abs(nilaiSkuad(t) - nilaiSkuad(s.semua) - g.untung) < 0.011);
  }
});
test('rencana chip: hanya yang tersisa, satu per pekan, dan tidak lewat batas', () => {
  const d = dunia(), s = tim(d), q = saran(d, s);
  assert.deepEqual(q.chip.tersisa.map((c) => c.nama).sort(), ['bboost', 'freehit']);
  assert.deepEqual(chipTersisa({ ...d, gw: 20 }, s.chip).map((c) => c.nama), ['freehit']); // jendela baru
  const gw = Object.values(q.chip.rencana);
  assert.equal(new Set(gw).size, gw.length); assert.equal(gw.length, 2); assert.ok(gw.every((g) => g >= 17 && g <= 19));
  assert.equal(q.xi.length, 11); assert.equal(q.wildcard, null);
  if (q.chip.kini === 'freehit') { sah(q.freehit!.semua); assert.ok(q.freehit!.nilai >= q.harapan); }
});
test('harga jual, transfer gratis, dan ambang kartu', () => {
  assert.equal(hargaJual(5, 5.3), 5.1); assert.equal(hargaJual(5, 5.1), 5); assert.equal(hargaJual(5, 4.7), 4.7);
  const h = (a: number[]) => a.map((pakai, i) => ({ gw: i + 1, pakai }));
  assert.equal(transferGratis(h([0]), []), 1); assert.equal(transferGratis(h([0, 0, 0]), []), 3); assert.equal(transferGratis(h([0, 0, 0, 0, 0, 0, 0]), []), 5);
  assert.equal(transferGratis(h([0, 1]), []), 1); assert.equal(transferGratis(h([0, 0, 9]), [{ nama: 'wildcard', gw: 3 }]), 2); assert.equal(transferGratis(h([0, 3]), []), 1);
  const d = dunia(); d.pemain[0].kuning = 4; d.pemain[1].kuning = 9; d.pemain[2].kuning = 3;
  assert.deepEqual(ambangKartu(d).map((x) => [x.p.id, x.batas]).sort(), [[1, 19], [2, 32]]);
  assert.deepEqual(ambangKartu({ ...d, gw: 20 }).map((x) => x.p.id), [2]);
});
test('jalan ke target: laju dan peluangnya masuk akal', () => {
  assert.ok(Math.abs(normal(0) - 0.5) < 1e-6 && Math.abs(normal(1.96) - 0.975) < 1e-3 && Math.abs(normal(-1) - 0.1587) < 1e-3);
  const d = dunia(), J = jalur(d, [{ gw: 15, poin: 60, total: 600, peringkat: 2e6 }, { gw: 16, poin: 54, total: 654, peringkat: 18e5 }], [{ r: 100000, t: 800 }, { r: 1000000, t: 700 }])!;
  assert.equal(J.mu, 7); assert.equal(J.sisa, 22); assert.deepEqual(J.baris.map((b) => b.kurang), [46, 146]);
  for (const b of J.baris) for (let i = 1; i < 5; i++) assert.ok(b.peluang[i] >= b.peluang[i - 1]);
  assert.ok(J.baris[0].peluang[2] >= J.baris[1].peluang[2]);
  assert.equal(jalur(d, [], []), null);
});
test('vonis aset dan rangkuman 1.000 teratas', () => {
  const d = dunia(), s = tim(d), bintang = d.pemain.find((p) => !s.semua.includes(p) && p.pos === 3)!;
  Object.assign(bintang, { harga: 15, akhir: [15, 12, 10, 2, 2, 9] });
  const A = aset(d, s, 6), b = A.find((a) => a.p === bintang)!;
  assert.equal(b.vonis, 'mahal'); assert.ok(b.kurang > 0); assert.equal(b.poin6, 50);
  assert.ok(aset(d, null, 6).every((a) => a.vonis === null));
  const R = rangkum(d, 16, [{ skuad: [1, 2], kapten: 1, chip: [{ nama: 'freehit', gw: 9 }], hit: 0 }, { skuad: [1, 3], kapten: 3, chip: [], hit: 2 }]);
  assert.deepEqual([R.punya[1], R.punya[2], R.kapten[3], R.sisa.freehit, R.tanpaHit, R.hitRata], [100, 50, 50, 50, 50, 1]); assert.deepEqual(R.kapan.freehit, [9, 50]);
});
test('kabar FPL dibaca dalam bahasa Indonesia', () => {
  assert.equal(kabarId('Hamstring injury - Expected back 30 Dec'), 'Cedera hamstring - diperkirakan kembali 30 Desember');
  assert.equal(kabarId('Knock - 75% chance of playing'), 'Benturan - peluang main 75%');
  assert.equal(kabarId('Sesuatu yang baru'), 'Sesuatu yang baru');
});
