import assert from 'node:assert/strict';
import test from 'node:test';
import { ingat, lupakan, perbaruiIngatan } from '../lib/ingat.ts';

test('ingatan: sekali ambil, segar di belakang, dan diperbarui setelah tugas', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
  lupakan();
  let n = 0;
  const ambil = async () => ++n, tunggu = () => new Promise((r) => setImmediate(r));
  assert.deepEqual(await Promise.all([ingat('a', ambil), ingat('a', ambil)]), [1, 1]); // bersamaan tetap satu permintaan
  assert.equal(await ingat('a', ambil), 1);
  t.mock.timers.tick(61e3);
  assert.equal(await ingat('a', ambil), 1); // yang lama dipakai dulu
  await tunggu();
  assert.equal(await ingat('a', ambil), 2);
  t.mock.timers.tick(11 * 60e3);
  assert.equal(await ingat('a', ambil), 3); // terlalu lama, jadi ditunggu
  await perbaruiIngatan();
  assert.equal(await ingat('a', ambil), 4);
});
test('ingatan: kegagalan tidak disimpan, dan data lama bertahan', async () => {
  lupakan();
  await assert.rejects(ingat('b', async () => { throw new Error('putus'); }));
  assert.equal(await ingat('b', async () => 7), 7);
  let rusak = false;
  const ambil = async () => { if (rusak) throw new Error('putus'); return 1; };
  await ingat('c', ambil); rusak = true;
  await perbaruiIngatan();
  assert.equal(await ingat('c', ambil), 1);
});
