import assert from 'node:assert/strict';
import test from 'node:test';
import { bacaUmpan, type Berita } from '../lib/baca.ts';
import { bacaDetailEspn, bacaDetailIleague, bacaIsu, kueri, lomba } from '../lib/detail.ts';
import type { PemainLiga } from '../lib/pemain.ts';
import { hitungSuhu, membantah, nilaiRumor, susunRadar } from '../lib/radar.ts';
import { buatIndeks, kataCari, sebutan } from '../lib/sebut.ts';

const p = (n: string, k: string, l: string): PemainLiga => ({ id: `${k}-${n}`, n, k, l, pos: null, no: '', umur: null, neg: '', foto: null, main: 0, gol: 0, as: 0, kk: 0, km: 0 });
const mbappe = p('Kylian Mbappé', 'real-madrid', 'esp'), endrick = p('Endrick', 'real-madrid', 'esp'), rich = p('Richarlison', 'spurs', 'eng');
const x = buatIndeks([mbappe, p('Ethan Mbappé', 'lille', 'fra'), endrick, rich, p('Mohamad Andre Pangestu', 'semen-padang', 'idn2'), p('Andre Silva', 'persib', 'idn'), p('Thom Jan Marinus Haye', 'persib', 'idn'), p('Gabriel', 'arsenal', 'eng'), p('Gabriel Martinelli', 'arsenal', 'eng')]);
const cari = (j: string, ...k: string[]) => sebutan(j, k, x).map((a) => a.n);

test('nama di judul: keluarga dengan nama sama dibedakan lewat klub', () => {
  assert.deepEqual(cari('Mbappe scores again for Madrid', 'real-madrid'), ['Kylian Mbappé']);
  assert.deepEqual(cari('Mbappé, une soirée parfaite', 'lille'), ['Ethan Mbappé']);
  assert.deepEqual(cari('Mbappé wins award'), []); // tanpa klub, dua orang mungkin
  assert.deepEqual(cari('Kylian Mbappé wins award'), ['Kylian Mbappé']);
});
test('nama di judul: nama umum tidak dipasang sembarangan', () => {
  assert.deepEqual(cari('Andre Rosiade Bos Semen Padang Bicara', 'semen-padang'), []);
  assert.deepEqual(cari('Thom Haye Dipukul', 'persib'), ['Thom Jan Marinus Haye']);
  assert.deepEqual(cari('Richarlison agrees to join Trabzonspor'), ['Richarlison']);
  assert.deepEqual(cari('Here we go: update on Richarlison’s Tottenham exit', 'spurs'), ['Richarlison']);
  assert.deepEqual(cari('L’avenir d’Endrick au Real Madrid', 'real-madrid'), ['Endrick']);
  assert.deepEqual(cari('Gabriel Martinelli returns', 'arsenal'), ['Gabriel Martinelli']);
  const cocok = (n: string, j: string) => kataCari(p(n, 'ac-milan', 'ita')).some((k) => new RegExp(k, 'i').test(j));
  assert.ok(cocok('Luka Modric', 'Modrić back') && cocok('Kylian Mbappé', 'Mbappe scores') && cocok('Kylian Mbappé', 'MBAPPÉ') && cocok('Kim Min-Jae', 'for Kim Min-jae') && cocok('Kim Min-Jae', 'Kim Min Jae') && !cocok('Luka Modric', 'Milan win'));
});

const kini = Date.UTC(2026, 11, 23), b = (judul: string, tahap: number, media: string, tier = 2, klub: string[] = ['spurs'], jam = 5): Berita => ({ tautan: judul + media, judul, sumber: 's', media, tier, bahasa: 'en', terbit: new Date(kini - jam * 36e5).toISOString(), klub, liga: [], timnas: false, cedera: false, tahap, gambar: null });
test('suhu: 60% tahap, 40% ramai, turun bila dibantah', () => {
  assert.equal(hitungSuhu(7, 8, 1, 0, 0), 100);
  assert.ok(Math.abs(hitungSuhu(6, 12, 1, 13, 0) - 94) <= 4 && Math.abs(hitungSuhu(3, 5, 2, 3, 0) - 53) <= 4 && Math.abs(hitungSuhu(2, 3, 1, 1, 0) - 44) <= 4); // nilai Radar versi pertama
  assert.ok(hitungSuhu(5, 4, 2, 0, 50) < hitungSuhu(5, 4, 2, 0, 0));
});
test('satu media gosip tidak bisa membuat rumor terlihat hampir jadi', () => {
  const satu = nilaiRumor(rich, [b('Richarlison done deal', 6, 'Gosip', 3)], kini)!;
  assert.equal(satu.tahap, 3); assert.ok(satu.suhu < 60);
  assert.equal(nilaiRumor(rich, [b('Sama persis medical', 6, 'BBC', 1), b('Sama persis medical', 6, 'AOL', 3)], kini)!.sinyal[0].media, 'BBC');
  assert.equal(nilaiRumor(rich, [b('Richarlison medical', 6, 'A', 3), b('Richarlison tes medis', 6, 'B', 3)], kini)!.tahap, 6);
});
test('tujuan di luar tujuh liga dibaca dari judul, calon pengganti tidak dihitung', () => {
  const r = nilaiRumor(rich, [b('Richarlison agrees to join Trabzonspor from Tottenham', 5, 'BBC', 1)], kini)!;
  assert.deepEqual([r.ke, r.keLain, r.tahap, r.media], [[], 'Trabzonspor', 5, 1]);
  assert.deepEqual(nilaiRumor(endrick, [b('Endrick loan talks with Milan', 3, 'A', 2, ['real-madrid', 'ac-milan'])], kini)!.ke, ['ac-milan']);
  assert.equal(nilaiRumor(endrick, [b('Forbs among Endrick alternatives for Milan', 2, 'A')], kini), null);
  assert.equal(nilaiRumor(mbappe, [b('Mbappé joins Real Madrid from PSG', 7, 'A')], kini), null); // kedatangan lama, bukan rumor
  assert.equal(susunRadar([b('Striker linked with move', 1, 'A')], x, kini).lain.length, 1);
});
test('suhu tidak bergantung pada urutan berita', () => {
  const a = [b('Judul sama persis', 2, 'Bulinews', 3), b('Judul sama persis', 2, 'Yahoo', 3), b('Judul lain sekali', 2, 'Yahoo', 3)];
  assert.equal(nilaiRumor(rich, a, kini)!.media, nilaiRumor(rich, a.slice().reverse(), kini)!.media);
});
test('here we go menaikkan suhu setara tes medis, kecuali yang membantahnya', () => {
  const a = [b('Richarlison agrees to join Trabzonspor', 5, 'BBC', 1)], r = nilaiRumor(rich, [...a, b('Here we go – Romano on Richarlison exit', 5, 'Spurs Web')], kini)!, biasa = nilaiRumor(rich, [...a, b('Richarlison deal agreed', 5, 'Spurs Web')], kini)!;
  assert.deepEqual([r.hwg, r.tahap, biasa.hwg], [true, 5, false]);
  assert.ok([8, 9].includes(r.suhu - biasa.suhu)); // satu tahap = 60/7, dibulatkan
  assert.equal(nilaiRumor(rich, [b("No habrá 'here we go' con Richarlison", 5, 'A')], kini)!.hwg, false);
});
test('bantahan dan isu', () => {
  assert.ok(membantah('Richarlison refutes exit claims') && membantah('Spaso Bantah Hengkang') && !membantah('Richarlison scores twice'));
  const isu = (judul: string, lain = {}) => bacaIsu({ judul, tahap: 0, cedera: false, ...lain });
  assert.deepEqual([isu('X', { tahap: 2 }), isu('X', { cedera: true }), isu('Saka signs new contract'), isu('Player banned for three games'), isu('Raphinha is fine after red card for rival')], ['transfer', 'cedera', 'kontrak', 'disiplin', null]);
  const rss = (j: string) => bacaUmpan(`<rss><channel><item><title>${j}</title><link>https://a.id/1</link><pubDate>${new Date(kini).toUTCString()}</pubDate></item></channel></rss>`, { id: 'a', nama: 'A', url: '', bahasa: 'id', tier: 2, liga: 'idn' }, kini)[0].cedera;
  assert.deepEqual([rss('Persib Sapu Bersih Fase Grup ACL 2'), rss('Bek Persib Cedera ACL'), rss('Persib star suffers ACL injury')], [false, true, true]);
});
test('detail ESPN: hasil dilihat dari sisi timnya, juga saat tandang', () => {
  const d = bacaDetailEspn({ athlete: { displayHeight: "5' 10\"", displayWeight: '163 lbs', displayDOB: '20/12/1998' } }, { statistics: { names: ['starts', 'totalGoals'], splits: [{ displayName: '2026-27 LALIGA', stats: ['17', '17'] }] } },
    { names: ['totalGoals'], seasonTypes: [{ categories: [{ events: [{ eventId: '1', stats: ['2'] }] }] }], events: { 1: { id: '1', atVs: '@', gameDate: '2026-12-02T18:00:00Z', homeTeamScore: '0', awayTeamScore: '4', opponent: { displayName: 'Real Sociedad' } } } }, { teamHistory: [{ displayName: 'Real Madrid', seasons: '2024-CURRENT' }] });
  assert.deepEqual([d.tinggi, d.berat, d.lahir, d.stat[0].nama, d.stat[0].gol], [178, 74, '1998-12-20', 'LaLiga 2026/27', 17]);
  assert.deepEqual([d.laga[0].skor, d.laga[0].hasil, d.laga[0].tandang, d.laga[0].gol, d.karier[0].masa], ['4–0', 'M', true, 2, '2024-sekarang']);
  assert.deepEqual(bacaDetailEspn(null, null, null, null).laga, []);
  assert.equal(lomba('2026-27 Copa del Rey'), 'Copa del Rey 2026/27');
});
test('detail I.League: riwayat klub dan laga', () => {
  const td = (...a: string[]) => `<tr>${a.map((s) => `<td class="n">${s}</td>`).join('')}</tr>`;
  const h = `<div class="tab-pane" id="clubhistory"><table>${td('Kompetisi', 'Tahun', 'Klub', 'Main', 'Gol', 'Selamat', 'Kartu')}${td('BRI SUPER LEAGUE 2026-27', '2026', 'PERSIB BANDUNG', '14', '2', '0', '2/1')}</table></div><div class="tab-pane" id="matchhistory"><table>${td('Pertandingan', 'Gol', 'Selamat', 'Kartu')}${td('AREMA FC <b>3-6</b> PERSIB BANDUNG', '1', '0', '1/0')}</table></div>`;
  const d = bacaDetailIleague(h, 'Persib');
  assert.deepEqual([d.stat[0].main, d.stat[0].gol, d.stat[0].kk, d.stat[0].km], [14, 2, 2, 1]);
  assert.deepEqual([d.laga[0].lawan, d.laga[0].skor, d.laga[0].hasil, d.laga[0].tandang, d.laga[0].gol], ['Arema FC', '6–3', 'M', true, 1]);
});
test('pencarian Google: nama pendek dan nama Indonesia disertai klub', () => {
  assert.equal(kueri(mbappe, false), '"Kylian Mbappé" when:30d');
  assert.equal(kueri(rich, false), '"Richarlison" "Spurs" when:30d');
  assert.match(kueri(p('Beckham Putra Nugraha', 'persib', 'idn'), false), /^\("Beckham Putra Nugraha" OR "Beckham Putra" OR "Putra Nugraha"\) "Persib" when:180d$/);
});
