/** Menguji proyeksi pada pekan yang sudah lewat, hanya dengan data sebelum pekan itu. Jalankan: npm run ketepatan */
import { ringkas } from '../lib/fpl.ts';
import { ambilPasar } from '../lib/pasar.ts';
import { ATUR, proyeksikan, ringkasPekan, urutLettura, type Atur, type Riwayat } from '../lib/proyeksi.ts';

const API = 'https://fantasy.premierleague.com/api', ambil = async (j: string) => (await fetch(API + j, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Lettura/1.0)' } })).json();
const [b, f] = await Promise.all([ambil('/bootstrap-static/'), ambil('/fixtures/')]), d = ringkas(b, f);
const selesai: number[] = b.events.filter((e: { finished: boolean }) => e.finished).map((e: { id: number }) => e.id), r: Riwayat = {};
await Promise.all(selesai.map(async (g) => { r[g] = ringkasPekan(await ambil(`/event/${g}/live/`), true); }));

d.pasar = await ambilPasar(d.laga);
console.log(Object.keys(d.pasar).length, 'laga punya odds');

export function nilai(pekan: number[], atur: Atur = ATUR, ulang = 1200) {
  const cara = ['Lettura', 'Rata-rata 4 GW', 'Rata-rata musim'], e2 = [0, 0, 0], e1 = [0, 0, 0], kapten = [0, 0, 0], sebelas = [0, 0, 0], urut = [0, 0, 0];
  let n = 0, brier = 0, dasar = 0, tot = 0, bias = 0; const kotak = [0, 1, 2, 3, 4].map(() => ({ n: 0, p: 0, y: 0 }));
  for (const g of pekan) {
    const P = proyeksikan(d, r, g, 1, { atur, ulang, abaikanKabar: true });
    // Hanya pemain yang bermain di salah satu dari tiga pekan sebelumnya. Kabar cedera lama tidak tersedia, jadi semua cara sama-sama buta.
    const s = d.pemain.filter((p) => [1, 2, 3].some((x) => r[g - x]?.p[p.id])).map((p) => {
      const poin = (x: number) => r[x]?.p[p.id]?.[13] ?? 0, rata = (k: number) => { let j = 0; for (let x = g - k; x < g; x++) j += poin(x); return j / k; };
      return { y: poin(g), v: [P.get(p.id)!.xp[0], rata(Math.min(4, g - 1)), rata(g - 1)], p10: P.get(p.id)!.p10, ep: P.get(p.id)!.xp[0] };
    });
    const ry = pangkat(s.map((x) => x.y));
    for (let c = 0; c < 3; c++) {
      for (const x of s) { e2[c] += (x.y - x.v[c]) ** 2; e1[c] += Math.abs(x.y - x.v[c]); }
      const u = c ? s.slice().sort((x, y) => y.v[c] - x.v[c]) : urutLettura(s);
      kapten[c] += u[0].y; sebelas[c] += u.slice(0, 11).reduce((j, x) => j + x.y, 0) / 11; urut[c] += korelasi(pangkat(s.map((x) => x.v[c])), ry);
    }
    for (const x of s) { const y = x.y >= 10 ? 1 : 0; tot += y; brier += (x.p10 / 100 - y) ** 2; bias += x.ep - x.y; const k = kotak[x.p10 < 2 ? 0 : x.p10 < 5 ? 1 : x.p10 < 9 ? 2 : x.p10 < 14 ? 3 : 4]; k.n++; k.p += x.p10; k.y += y; }
    n += s.length;
  }
  dasar = tot / n;
  return { n, bias: bias / n, cara: cara.map((c, i) => ({ cara: c, rmse: Math.sqrt(e2[i] / n), mae: e1[i] / n, urutan: urut[i] / pekan.length, kapten: kapten[i] / pekan.length, sebelas: sebelas[i] / pekan.length })), brier: brier / n, brierDasar: dasar * (1 - dasar), kotak: kotak.map((k) => ({ n: k.n, perkiraan: k.p / (k.n || 1), nyata: (100 * k.y) / (k.n || 1) })) };
}
function pangkat(a: number[]) { const u = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), o = Array<number>(a.length); for (let i = 0; i < u.length;) { let j = i; while (j < u.length && u[j][0] === u[i][0]) j++; for (let k = i; k < j; k++) o[u[k][1]] = (i + j - 1) / 2; i = j; } return o; }
function korelasi(a: number[], b: number[]) { const m = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length, p = m(a), q = m(b); let u = 0, v = 0, w = 0; a.forEach((x, i) => { u += (x - p) * (b[i] - q); v += (x - p) ** 2; w += (b[i] - q) ** 2; }); return u / Math.sqrt(v * w); }

const akhir = selesai.at(-1)!, uji = selesai.filter((g) => g > 5), tala = uji.filter((g) => g <= Math.min(10, akhir - 3)), periksa = uji.filter((g) => !tala.includes(g));
if (process.argv[2] === 'tala') {
  // Penyetelan hanya memakai pekan awal, supaya pekan akhir tetap jadi ujian yang jujur.
  const coba: Partial<Atur>[] = [{}, { bobotPasar: 0, pasarLangsung: 0 }, { bobotPasar: 0 }, { pasarLangsung: 0 }, { bobotPasar: 0.6 }, { pasarLangsung: 0.7 }, { bobotXg: 0.5 }, { bobotXg: 0.85 }, { remTim: 2 }, { remTim: 7 }, { paruhTim: 6 }, { paruhPemain: 7 }, { remPemain: 3 }, { remPemain: 10 }, { bobotGol: 0 }, { bobotGol: 0.3 }, { paruhMenit: 1.5 }, { paruhMenit: 5 }, { remMenit: 0.3 }, { remMenit: 1.2 }];
  for (const c of coba) { const h = nilai(tala, { ...ATUR, ...c }, 800); console.log(JSON.stringify(c).padEnd(22), 'rmse', h.cara[0].rmse.toFixed(4), 'mae', h.cara[0].mae.toFixed(3), 'urutan', h.cara[0].urutan.toFixed(3), 'brier', h.brier.toFixed(5), 'bias', h.bias.toFixed(3)); }
} else for (const [nama, pk] of [['setelan', tala], ['ujian', periksa]] as const) {
  const h = nilai(pk, ATUR, 3000);
  console.log(`\n${nama}: GW${pk[0]}-${pk.at(-1)}, ${h.n} data, bias ${h.bias.toFixed(2)}, brier 10+ ${h.brier.toFixed(4)} (menebak rata-rata: ${h.brierDasar.toFixed(4)})`);
  console.table(h.cara.map((c) => ({ ...c, rmse: +c.rmse.toFixed(3), mae: +c.mae.toFixed(3), urutan: +c.urutan.toFixed(3), kapten: +c.kapten.toFixed(1), sebelas: +c.sebelas.toFixed(2) })));
  console.table(h.kotak.map((k) => ({ n: k.n, perkiraan: +k.perkiraan.toFixed(1), nyata: +k.nyata.toFixed(1) })));
}
