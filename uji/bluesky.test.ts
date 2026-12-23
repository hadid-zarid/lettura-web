import assert from 'node:assert/strict';
import test from 'node:test';
import { bacaTahap } from '../lib/baca.ts';
import { AKUN, bacaKiriman, judulKiriman } from '../lib/bluesky.ts';
import { JURNALIS, mediaSaja } from '../lib/jurnalis.ts';
import { SUMBER } from '../lib/sumber.ts';

const orang = (n: string) => JURNALIS.find((j) => j.nama === n)!, kini = Date.UTC(2026, 11, 23);
const kirim = (text: string, lain = {}, embed?: object) => ({ post: { uri: 'at://did/app.bsky.feed.post/abc', record: { text, createdAt: new Date(kini - 36e5).toISOString(), langs: ['en'] }, embed }, ...lain });

test('tiap akun milik jurnalis di daftar, tanpa alamat ganda', () => {
  for (const n of Object.keys(AKUN)) assert.ok(orang(n), n);
  assert.equal(new Set(Object.values(AKUN)).size, Object.keys(AKUN).length);
  assert.equal(new Set(SUMBER.map((s) => s.id)).size, SUMBER.length);
});
test('judul kiriman tanpa emoji, tautan, dan sebutan akun', () => {
  assert.equal(judulKiriman('🚨 Arsenal agree £60m deal for Antonio Nusa\n\nW/ @lauriewhitwell.bsky.social  @theathleticfc.bsky.social\nwww.nytimes.com/athletic/788...'), 'Arsenal agree £60m deal for Antonio Nusa');
  assert.equal(judulKiriman('New story', 'Why Arsenal want Antonio Nusa in January'), 'Why Arsenal want Antonio Nusa in January');
  const p = judulKiriman('Arsenal kata '.repeat(40)); assert.ok(p.length <= 201 && p.endsWith('…'));
});
test('"no habrá here we go" bukan kesepakatan', () => {
  assert.equal(bacaTahap("No habrá 'here we go' con Militao: se queda en el Real Madrid"), 1);
  assert.equal(bacaTahap('Kevin De Bruyne Given Green Light to Leave Napoli as PSV Push to Complete January Transfer'), 4);
  assert.equal(bacaTahap('Arsenal complete signing of Nusa'), 7);
  assert.equal(bacaTahap('Richarlison to Trabzonspor, here we go!'), 5);
});
test('hanya kabar bola dari jurnalisnya sendiri', () => {
  const o = orang('David Ornstein'), baca = (x: object) => bacaKiriman([x], o, 'david-ornstein.bsky.social', kini);
  const [b] = baca(kirim('Arsenal agree deal to sign Antonio Nusa from RB Leipzig'));
  assert.deepEqual([b.media, b.tier, b.tahap, b.tautan, mediaSaja(b.media)], ['David Ornstein, Bluesky', 1, 5, 'https://bsky.app/profile/david-ornstein.bsky.social/post/abc', 'The Athletic']);
  assert.ok(b.klub.includes('arsenal'));
  assert.equal(baca(kirim('Happy Christmas everyone, have a lovely day')).length, 0);
  assert.equal(baca(kirim('Arsenal agree deal to sign Antonio Nusa', { reason: {} })).length, 0);
  assert.equal(baca(kirim('Arsenal agree deal to sign Antonio Nusa', { reply: {} })).length, 0);
  assert.equal(bacaKiriman([kirim('Arsenal agree deal to sign Antonio Nusa')], o, 'x', kini + 20 * 864e5).length, 0);
});
