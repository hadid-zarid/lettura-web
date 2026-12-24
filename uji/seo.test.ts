import assert from 'node:assert/strict';
import test from 'node:test';
import { KLUB } from '../lib/klub.ts';
import type { PemainLiga } from '../lib/pemain.ts';
import { ALAMAT, bolehIndeks, dataKlub, dataPemain, petaSitus, seo, teksJson } from '../lib/seo.ts';

const p = (id: string, main: number) => ({ id, n: 'A </script><b>', k: 'real-madrid', l: 'esp', main, foto: null, neg: '' }) as unknown as PemainLiga;
test('peta situs: tanpa kembar, semua klub ada, pemain yang jarang main dilewati', () => {
  const a = petaSitus([p('esp-1', 20), p('esp-1', 20), p('esp-2', 1)]);
  assert.equal(new Set(a).size, a.length);
  assert.ok(a.every((u) => u.startsWith(ALAMAT) && !u.includes('&') && !/masuk|pengaturan/.test(u)));
  assert.ok(Object.keys(KLUB).every((k) => a.includes(`${ALAMAT}/klub/${k}`)));
  assert.ok(a.includes(`${ALAMAT}/pemain/esp-1`) && !a.includes(`${ALAMAT}/pemain/esp-2`));
});
test('situs terkunci dan salinan uji coba tidak masuk Google', () => {
  assert.equal(bolehIndeks(), true);
  process.env.SITUS_TERKUNCI = '1';
  assert.deepEqual(seo({ judul: 'a', uraian: 'b', jalur: '/' }).robots, { index: false, follow: false });
  delete process.env.SITUS_TERKUNCI; process.env.VERCEL_ENV = 'preview';
  assert.equal(bolehIndeks(), false);
  delete process.env.VERCEL_ENV;
});
test('data terstruktur bisa dibaca dan tidak bisa menutup tag script', () => {
  const t = teksJson(dataPemain(p('esp-1', 9)));
  assert.ok(!t.includes('<')); assert.equal(JSON.parse(t)['@graph'][0].name, 'A </script><b>');
  assert.equal(JSON.parse(teksJson(dataKlub('real-madrid')))['@graph'][1].itemListElement.length, 3);
});
