import assert from 'node:assert/strict';
import test from 'node:test';
import { bacaSkuadEspn, bacaSkuadIleague, bacaTopSkor, negara, pasangFoto, saringPemain, type PemainLiga } from '../lib/pemain.ts';

const p = (id: string, n: string, lain: Partial<PemainLiga> = {}): PemainLiga => ({ id, n, k: 'arsenal', l: 'eng', pos: 'M', no: '', umur: 25, neg: '', foto: null, main: 0, gol: 0, as: 0, kk: 0, km: 0, ...lain });

test('skuad ESPN: statistik dibaca, yang belum bermain bernilai nol', () => {
  const [a, b] = bacaSkuadEspn({ athletes: [
    { id: '231388', displayName: 'Kylian Mbappé', age: 28, jersey: '10', citizenship: 'France', position: { abbreviation: 'F' }, statistics: { splits: { categories: [{ stats: [{ name: 'appearances', value: 18 }, { name: 'totalGoals', value: 17 }, { name: 'goalAssists', value: 3 }] }] } } },
    { id: '1', displayName: 'Baru' },
  ] }, 'real-madrid', 'esp');
  assert.deepEqual([a.n, a.pos, a.no, a.neg, a.main, a.gol, a.as, a.foto], ['Kylian Mbappé', 'F', '10', 'Prancis', 18, 17, 3, null]);
  assert.deepEqual([b.pos, b.umur, b.main, b.gol], [null, null, 0, 0]);
});

const kartu = (u: string, no: string, usia: string) => `<!-- Item Player --><a href="https://ileague.id/clubs/${u}?token=x"><img src="https://assets.ileague.id/uploads/images/player/95/11/PE1.jpg"></a><span class="number-player" style="font-size: 25px">\n ${no} </span><table><tr><td class="noborder">\n Negara</td>\n<td class="noborder"> INDONESIA</td></tr><tr><td class="noborder">Penampilan</td><td align="right">13</td></tr><tr><td>Usia</td><td align="right">${usia}</td></tr></table>`;
test('skuad I.League: ofisial dilewati, pemain ganda digabung, gol di luar sepuluh besar kosong', () => {
  const h = kartu('singleplayer/m/beckham_putra', '7', '25') + kartu('singleplayer/m/beckham_putra', '7', '25') + kartu('singleofficial/m/pelatih', '', '50') + kartu('singleplayer/m/bal%C5%A1a_sekulic', '9', '0');
  const a = bacaSkuadIleague(h, 'persib', 'idn', new Map([['balša_sekulic', 8]]), new Map());
  assert.equal(a.length, 2);
  assert.deepEqual([a[0].n, a[0].no, a[0].neg, a[0].main, a[0].umur, a[0].gol, a[0].pos], ['Beckham Putra', '7', 'Indonesia', 13, 25, null, null]);
  assert.equal(a[0].tk, 'x');
  assert.deepEqual([a[1].n, a[1].gol, a[1].umur], ['Balša Sekulic', 8, null]);
});

test('sepuluh teratas: gol dan assist tidak tercampur', () => {
  const li = (s: string, n: number) => `<li><a href="https://ileague.id/clubs/singleplayer/m/${s}"> X </a><span class="points">${n}</span></li>`;
  const h = `<div class="player-ranking tab-pane active" id="goals">${li('a_b', 12)}${li('c', 11)}</div><div class="player-ranking tab-pane" id="assists">${li('c', 7)}</div>`;
  assert.deepEqual([...bacaTopSkor(h, 'goals')], [['a_b', 12], ['c', 11]]);
  assert.deepEqual([...bacaTopSkor(h, 'assists')], [['c', 7]]);
  assert.equal(bacaTopSkor('', 'goals').size, 0);
});

test('nama negara diterjemahkan', () => {
  assert.deepEqual(['Germany', 'England', 'Türkiye', 'BRAZIL', 'Ivory Coast', 'Czechia', '', undefined].map(negara), ['Jerman', 'Inggris', 'Turki', 'Brasil', 'Pantai Gading', 'Ceko', '', '']);
});

test('foto FPL hanya dipasang bila cocok dengan tepat satu pemain', () => {
  const a = pasangFoto([p('1', 'Bruno Guimarães'), p('2', 'Gabriel Jesus'), p('3', 'Gabriel Martinelli')], [{ n: 'Guimaraes', k: 'arsenal', foto: 'x' }, { n: 'Gabriel', k: 'arsenal', foto: 'y' }]);
  assert.deepEqual(a.map((x) => x.foto), ['x', null, null]);
});

test('saring dan urut: tanpa aksen, dan gol yang tidak diketahui di bawah nol', () => {
  const a = [p('1', 'Luka Modrić', { gol: 0, main: 3 }), p('2', 'Beckham Putra', { gol: null, main: 30 }), p('3', 'Bukayo Saka', { gol: 5, umur: 24, pos: 'F' })];
  assert.deepEqual(saringPemain(a, {}).map((x) => x.id), ['3', '1', '2']);
  assert.deepEqual(saringPemain(a, { q: 'modric LUKA' }).map((x) => x.id), ['1']);
  assert.deepEqual(saringPemain(a, { pos: 'F' }).map((x) => x.id), ['3']);
  assert.deepEqual(saringPemain(a, { urut: 'main' }).map((x) => x.id), ['2', '1', '3']);
});
