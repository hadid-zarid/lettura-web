import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bacaTahap, besarkan, bacaUmpan, tanpaKembar } from '../lib/baca.ts';
import { jadwalTermudah, klasemen, perluSegar, xiTerbaik, type Fpl, type Pemain } from '../lib/fpl.ts';
import { kenaliKlub } from '../lib/klub.ts';
import type { Sumber } from '../lib/sumber.ts';

const EN: Sumber = { id: 'x', nama: 'X', url: '', bahasa: 'en', tier: 2, liga: 'eng' };
const rss = (isi: string) => `<?xml version="1.0"?><rss><channel>${isi}</channel></rss>`;
const item = (j: string, l = 'https://a.b/1', d = new Date().toUTCString()) => `<item><title>${j}</title><link>${l}</link><pubDate>${d}</pubDate></item>`;

test('klub: nama ganda tidak tertukar', () => {
  assert.deepEqual(kenaliKlub('Inter Miami win again', 'eng', 'en'), []);
  assert.deepEqual(kenaliKlub('A nice win for Arsenal', 'eng', 'en'), ['arsenal']);
  assert.deepEqual(kenaliKlub('Atletico Madrid beat Real Madrid', 'esp', 'en').sort(), ['atletico-madrid', 'real-madrid']);
  assert.deepEqual(kenaliKlub('El Atlético de Madrid gana', 'esp', 'es'), ['atletico-madrid']);
  assert.deepEqual(kenaliKlub('Inter Milan menang', 'idn', 'id'), ['inter-milan']);
  assert.deepEqual(kenaliKlub('MU Tumbang Lagi', 'idn', 'id'), ['man-utd']);
  assert.deepEqual(kenaliKlub('Semen Padang FC Bidik Promosi', 'idn2', 'id'), ['semen-padang']);
});

test('tahap transfer', () => {
  const kasus: [string, number][] = [
    ['Official: Starting XIs for AC Milan vs. Como', 0], ['Official: Milan sign Rossi from Roma', 7], ['Persib Resmi Rekrut Striker Brasil', 7],
    ['Richarlison agrees to join Trabzonspor from Tottenham', 5], ['Richarlison set to undergo medical for £10m transfer', 6],
    ['Ollie Watkins signs new contract', 0], ['Tottenham agree terms with Italian guru as new sporting director', 0], ['Five players could agree transfer moves next week', 2],
    ['Arsenal in talks to sign winger', 3], ['Arsenal beat Chelsea 2-0', 0], ['Manchester United sign Rossi in desperate bid to avoid relegation', 0],
  ];
  for (const [j, t] of kasus) assert.equal(bacaTahap(j), t, j);
});

test('RSS: entitas, tautan berbahaya, berita lama, dan olahraga lain', () => {
  const lama = new Date(Date.now() - 20 * 864e5).toUTCString();
  const a = bacaUmpan(rss(item('Arsenal &amp;amp; Chelsea &#8217;draw&#8217;') + item('Jahat', 'javascript:alert(1)') + item('Arsenal lama', 'https://a.b/2', lama) + item('NBA: Arsenal fan', 'https://a.b/3')), EN);
  assert.equal(a.length, 1);
  assert.equal(a[0].judul, 'Arsenal & Chelsea ’draw’');
});

test('Google News: nama media dipisah, timnas negara lain tidak ikut', () => {
  const s: Sumber = { ...EN, bahasa: 'id', liga: 'idn', google: true, timnas: true };
  const a = bacaUmpan(rss(`<item><title>Timnas Indonesia Menang - Bola.com</title><link>https://n/1</link><source url="x">Bola.com</source><pubDate>${new Date().toUTCString()}</pubDate></item>` + item('Timnas Argentina Juara', 'https://n/2')), s);
  assert.equal(a[0].judul, 'Timnas Indonesia Menang'); assert.equal(a[0].media, 'Bola.com'); assert.equal(a[0].timnas, true); assert.equal(a[1].timnas, false);
});

test('cerita kembar hanya muncul sekali', () => {
  assert.equal(tanpaKembar([{ judul: 'Richarlison joins Trabzonspor from Tottenham' }, { judul: 'Trabzonspor sign Tottenham striker Richarlison' }, { judul: 'Arsenal win' }], 9).length, 2);
});

test('jadwal pengambilan FPL', () => {
  const kini = Date.parse('2026-12-23T12:00:00Z'), jam = (n: number) => new Date(kini + n * 36e5).toISOString();
  assert.equal(perluSegar(null, null, kini), true);
  assert.equal(perluSegar(jam(-1), jam(72), kini), false);
  assert.equal(perluSegar(jam(-6), jam(72), kini), true);
  assert.equal(perluSegar(jam(-1), jam(20), kini), true);
  assert.equal(perluSegar(jam(-0.5), jam(20), kini), false);
});

const p = (id: number, pos: number, ep: number): Pemain => ({ id, hargaAwal: 5, epFpl: 0, xp: [], p10: 0, zonk: 0, main: 0, alasan: [], rinci: [], siap: [], akhir: [], luck: 0, xgi6: 0, gi6: 0, kuning: 0, penalti: false, masuk: 0, keluar: 0, ubahHarga: 0, kabarPada: null, kode: id, pos, ep, n: `p${id}`, t: 'A', harga: 5, form: 0, poin: 0, menit: 0, milik: 0, status: 'a', peluang: null, kabar: '', xgi90: 0 });
test('XI terbaik mematuhi formasi', () => {
  const s = [p(1, 1, 4), p(2, 1, 3), p(3, 2, 1), p(4, 2, 1), p(5, 2, 1), p(6, 2, 0), p(7, 2, 0), p(8, 3, 9), p(9, 3, 8), p(10, 3, 7), p(11, 3, 6), p(12, 3, 5), p(13, 4, 9), p(14, 4, 8), p(15, 4, 2)];
  const h = xiTerbaik(s);
  assert.equal(h.xi.length, 11); assert.equal(h.cadangan.length, 4);
  assert.deepEqual([1, 2, 3, 4].map((q) => h.xi.filter((x) => x.pos === q).length), [1, 3, 5, 2]);
  assert.equal(h.total, 59);
});

test('klasemen dan jadwal termudah', () => {
  const l = { gw: 1, ko: null, fh: 2, fa: 4 };
  const d: Fpl = { gw: 2, deadline: null, gwTerakhir: 1, tim: { A: 'A', B: 'B', C: 'C' }, kode: {}, golTim: {}, golLalu: {}, prediksi: [], studi: null, rata: {}, manajer: 0, chip: [], pemain: [], laga: [{ ...l, h: 'A', a: 'B', sh: 2, sa: 0, usai: true }, { ...l, gw: 2, h: 'B', a: 'A', sh: null, sa: null, usai: false }] };
  assert.deepEqual(klasemen(d).map((x) => [x.t, x.poin]), [['A', 3], ['C', 0], ['B', 0]]);
  assert.deepEqual(jadwalTermudah(d).map((x) => x.t), ['B', 'A', 'C']);
});

test('transfer yang dulu terlewat dan foto yang diperbesar', () => {
  assert.equal(bacaTahap("Frosinone, Paulos Abraham è arrivato a Villa Stuart: iniziate le visite mediche dell'attaccante"), 6);
  assert.equal(bacaTahap('Man Utd tipped to sign Jarrad Branthwaite in January on one condition'), 1);
  assert.equal(bacaTahap("Six members of Maradona's medical team guilty of contributing to his death"), 0);
  assert.equal(bacaTahap('Brighton latest: Dunk signs one-year contract extension'), 0);
  assert.equal(besarkan('https://ichef.bbci.co.uk/ace/standard/240/a.jpg'), 'https://ichef.bbci.co.uk/ace/standard/800/a.jpg');
  assert.equal(besarkan('https://x.test/uploads/2026/a-150x150.jpg'), 'https://x.test/uploads/2026/a.jpg');
  assert.equal(besarkan('https://x.test/uploads/2026/a-414x276.jpg'), 'https://x.test/uploads/2026/a-414x276.jpg');
});
