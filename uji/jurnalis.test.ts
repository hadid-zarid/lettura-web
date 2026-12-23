import assert from 'node:assert/strict';
import test from 'node:test';
import { bacaUmpan } from '../lib/baca.ts';
import { JURNALIS, jurnalisBerita, jurnalisDiJudul, kelompokJurnalis, mediaSaja, tierBerita } from '../lib/jurnalis.ts';
import { KLUB, LIGA } from '../lib/klub.ts';

const nama = (j: string) => jurnalisDiJudul(j).map((x) => x.nama);
test('daftar jurnalis: 84 nama unik dengan liputan yang dikenal', () => {
  assert.equal(new Set(JURNALIS.map((j) => j.nama)).size, 84);
  for (const j of JURNALIS) for (const c of j.liput) assert.ok(c === '*' || LIGA[c] || KLUB[c], `${j.nama}: ${c}`);
  assert.equal(new Set(kelompokJurnalis(new Map()).flatMap(([, a]) => a)).size, 84);
});
test('nama di judul: beraksen, nama belakang khas, dan nama umum', () => {
  assert.deepEqual(nama('Pedullà: Napoli su Lucca'), ['Alfredo Pedullà']);
  assert.deepEqual(nama('Ornstein: Arsenal agree fee'), ['David Ornstein']);
  assert.deepEqual(nama('Romano scores for Cremonese'), []);
  assert.deepEqual(nama('Law change for offside'), []);
});
test('tier: liputan, kutipan, dan here we go', () => {
  const t = (judul: string, media: string, klub: string[], m: number) => tierBerita({ judul, media, klub }, m);
  assert.equal(t('Ornstein: Arsenal agree fee', 'Gosip', ['arsenal'], 3), 2); // mengutip, naik satu tingkat saja
  assert.equal(t('Ornstein: Arsenal agree fee', 'BBC', ['arsenal'], 2), 1);
  assert.equal(t('Matt Law: Milan talks', 'Gosip', ['ac-milan'], 3), 2);
  assert.equal(t('Spurs latest', 'Alasdair Gold, football.london', ['spurs'], 3), 2);
  assert.equal(t('Milan latest', 'Alasdair Gold, football.london', ['ac-milan'], 3), 3);
  assert.equal(t('Fabrizio Romano on Toney', 'X', [], 2), 2);
  assert.equal(t('Fabrizio Romano: here we go for Toney', 'X', [], 2), 1);
});
test('penulis dibaca dari umpan dan medianya tetap satu', () => {
  const u = (a: string) => bacaUmpan(`<rss xmlns:dc="x"><channel><item><title>Liverpool injury news</title><link>https://a.uk/1</link><pubDate>${new Date().toUTCString()}</pubDate>${a}</item></channel></rss>`, { id: 'echo', nama: 'Liverpool Echo', url: '', bahasa: 'en', tier: 3, liga: 'eng' })[0];
  const b = u('<author>x@y.com (Ian Doyle)</author>');
  assert.deepEqual([b.media, b.tier, mediaSaja(b.media), jurnalisBerita(b)[0].nama], ['Ian Doyle, Liverpool Echo', 2, 'Liverpool Echo', 'Ian Doyle']);
  assert.equal(u('<dc:creator><![CDATA[Paul Gorst]]></dc:creator>').media, 'Paul Gorst, Liverpool Echo');
  assert.equal(u('<dc:creator>Orang Lain</dc:creator>').media, 'Liverpool Echo');
  assert.equal(mediaSaja('Goal, Italia'), 'Goal, Italia');
});
