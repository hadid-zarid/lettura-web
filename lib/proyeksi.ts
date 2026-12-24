import type { Fpl, Laga, Pemain } from './fpl.ts';

/**
 * Proyeksi poin Lettura. Tiap laga dimainkan ribuan kali: gol tim diacak dari kekuatan serang dan bertahan,
 * lalu dibagikan ke pemain yang sedang di lapangan menurut xG dan xA-nya. Poin dihitung dengan aturan FPL.
 */

/** [menit, starter, xG, xA, gol, assist, penyelamatan, bonus, bps, kuning, kontribusi bertahan, clean sheet, kebobolan, poin] */
export type Catatan = [number, number, number, number, number, number, number, number, number, number, number, number, number, number];
export type Pekan = { final: boolean; maks: number; p: Record<string, Catatan> };
export type Riwayat = Record<string, Pekan>;
export type Alasan = { lawan: string; kandang: boolean; gol: number; pg: number; pa: number; pcs: number; pdc: number };
/** Poin rata-rata GW berikutnya menurut sumbernya. Jumlahnya sama dengan poin harapan. */
export const SUMBER_POIN = ['Menit main', 'Gol', 'Assist', 'Clean sheet', 'Kebobolan', 'Penyelamatan', 'Kontribusi bertahan', 'Kartu kuning', 'Bonus'] as const;
export type Proyeksi = { xp: number[]; p10: number; zonk: number; main: number; alasan: Alasan[]; rinci: number[]; siap: number[] };

export const ATUR = { paruhTim: 12, remTim: 3, bobotXg: 0.7, bobotPasar: 0.4, pasarLangsung: 0.5, paruhPemain: 14, remPemain: 8, bobotGol: 0.1, paruhMenit: 3, remMenit: 0.6, sebarBps: 8 };
export type Atur = typeof ATUR;

/* eslint-disable @typescript-eslint/no-explicit-any */
export function ringkasPekan(live: any, final: boolean): Pekan {
  const p: Pekan['p'] = {};
  let maks = 0;
  for (const { id, stats: s } of live.elements) {
    maks = Math.max(maks, id);
    if (s.minutes > 0) p[id] = [s.minutes, s.starts, +s.expected_goals, +s.expected_assists, s.goals_scored, s.assists, s.saves, s.bonus, s.bps, s.yellow_cards, s.defensive_contribution ?? 0, s.clean_sheets, s.goals_conceded, s.total_points];
  }
  return { final, maks, p };
}

function acakan(biji: number) {
  let a = biji >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const jepit = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const GOL = [0, 10, 6, 5, 4], BPS_GOL = [0, 12, 12, 18, 24], CS = [0, 4, 4, 1, 0];

export type Kekuatan = { serang: Record<string, number>; bertahan: Record<string, number>; kandang: number; tandang: number };

/** Kekuatan tim: xG dicampur gol nyata, laga lama makin kecil bobotnya, direm ke rata-rata liga. */
export function kekuatanTim(d: Fpl, r: Riwayat, sebelum: number, A: Atur = ATUR): Kekuatan {
  const tim = Object.keys(d.tim), T = new Map(d.pemain.map((p) => [String(p.id), p.t]));
  const jumlah = new Map<string, number>(), xg = new Map<string, number>();
  const laga = d.laga.filter((l) => l.usai && l.gw != null && l.gw < sebelum && l.sh != null && l.sa != null && r[l.gw]);
  for (const l of laga) for (const t of [l.h, l.a]) jumlah.set(`${l.gw}${t}`, (jumlah.get(`${l.gw}${t}`) ?? 0) + 1);
  for (const [g, w] of Object.entries(r)) for (const [id, c] of Object.entries(w.p)) { const t = T.get(id); if (t) xg.set(g + t, (xg.get(g + t) ?? 0) + c[2]); }
  const totG = laga.reduce((s, l) => s + l.sh! + l.sa!, 0), totX = laga.reduce((s, l) => s + (xg.get(`${l.gw}${l.h}`) ?? 0) / jumlah.get(`${l.gw}${l.h}`)! + (xg.get(`${l.gw}${l.a}`) ?? 0) / jumlah.get(`${l.gw}${l.a}`)!, 0);
  const skala = totX ? totG / totX : 1;
  const data = laga.map((l) => {
    const s = (t: string, gol: number) => A.bobotXg * skala * ((xg.get(`${l.gw}${t}`) ?? 0) / jumlah.get(`${l.gw}${t}`)!) + (1 - A.bobotXg) * gol;
    // Odds penutupan laga lama ikut dihitung: enam belas laga terlalu sedikit untuk mengenal tim hanya dari xG.
    const m = d.pasar?.[l.h + l.a], c = (x: number, i: number) => (m ? (1 - A.bobotPasar) * x + A.bobotPasar * m[i] : x);
    return { h: l.h, a: l.a, sh: c(s(l.h, l.sh!), 0), sa: c(s(l.a, l.sa!), 1), w: 0.5 ** ((sebelum - 1 - l.gw!) / A.paruhTim) };
  });
  const W = data.reduce((s, x) => s + x.w, 0), rem = 60;
  const kandang = (data.reduce((s, x) => s + x.w * x.sh, 0) + rem * 1.5) / (W + rem), tandang = (data.reduce((s, x) => s + x.w * x.sa, 0) + rem * 1.25) / (W + rem);
  const serang: Record<string, number> = Object.fromEntries(tim.map((t) => [t, 1])), bertahan = { ...serang };
  const K = A.remTim * ((kandang + tandang) / 2);
  for (let i = 0; i < 25; i++) for (const mode of [0, 1]) {
    const at = Object.fromEntries(tim.map((t) => [t, K])), bw = { ...at };
    for (const x of data) {
      const lh = kandang, la = tandang;
      if (mode === 0) { at[x.h] += x.w * x.sh; bw[x.h] += x.w * lh * bertahan[x.a]; at[x.a] += x.w * x.sa; bw[x.a] += x.w * la * bertahan[x.h]; }
      else { at[x.a] += x.w * x.sh; bw[x.a] += x.w * lh * serang[x.h]; at[x.h] += x.w * x.sa; bw[x.h] += x.w * la * serang[x.a]; }
    }
    const o = mode === 0 ? serang : bertahan;
    for (const t of tim) o[t] = at[t] / bw[t];
  }
  return { serang, bertahan, kandang, tandang };
}
export const golHarapan = (k: Kekuatan, h: string, a: string): [number, number] => [jepit(k.kandang * k.serang[h] * k.bertahan[a], 0.3, 4), jepit(k.tandang * k.serang[a] * k.bertahan[h], 0.25, 4)];

/** Perkiraan gol satu laga: hitungan Lettura digabung dengan odds bila sudah ada. */
export function golLaga(k: Kekuatan, d: Pick<Fpl, 'pasar'>, h: string, a: string, A: Atur = ATUR): [number, number] {
  const g = golHarapan(k, h, a), m = d.pasar?.[h + a], w = A.pasarLangsung;
  return m ? [g[0] ** (1 - w) * m[0] ** w, g[1] ** (1 - w) * m[1] ** w] : g;
}

type Bakat = { p: Pemain; xg: number; xa: number; sv: number; kk: number; dc: number; bps: number; mulai: number; masuk: number; lama: number };

/** Kemampuan tiap pemain per 90 menit, direm ke rata-rata posisinya, plus kebiasaan bermainnya. */
export function bakatPemain(d: Fpl, r: Riwayat, sebelum: number, A: Atur = ATUR): Map<number, Bakat> {
  const pekan = Object.keys(r).map(Number).filter((g) => g < sebelum).sort((a, b) => a - b);
  const main = new Set(d.laga.filter((l) => l.usai && l.gw != null).flatMap((l) => [`${l.gw}${l.h}`, `${l.gw}${l.a}`]));
  const kosong = () => ({ n: 0, gol: 0, umpan: 0, xg: 0, xa: 0, sv: 0, kk: 0, dc: 0, bps: 0, harga: 0 });
  const mentah = new Map<number, ReturnType<typeof kosong>>(), rata = [0, 1, 2, 3, 4].map(kosong);
  for (const p of d.pemain) {
    const o = kosong(), q = rata[p.pos];
    for (const g of pekan) {
      const c = r[g].p[p.id];
      if (!c) continue;
      const w = 0.5 ** ((sebelum - 1 - g) / A.paruhPemain), belakang = p.pos <= 2;
      o.n += (w * c[0]) / 90; o.gol += w * c[4]; o.umpan += w * c[5]; o.xg += w * ((1 - A.bobotGol) * c[2] + A.bobotGol * c[4]); o.xa += w * ((1 - A.bobotGol) * c[3] + A.bobotGol * c[5]);
      o.sv += w * c[6]; o.kk += w * c[9]; o.dc += w * c[10];
      o.bps += w * (c[8] - BPS_GOL[p.pos] * c[4] - 9 * c[5] - (belakang ? 12 * c[11] - 4 * c[12] : 0));
    }
    mentah.set(p.id, o);
    for (const k of ['n', 'gol', 'umpan', 'xg', 'xa', 'sv', 'kk', 'dc', 'bps'] as const) q[k] += o[k];
    q.harga += o.n * p.hargaAwal;
  }
  // Striker mendapat assist FPL jauh di atas xA-nya (bola muntah, penalti yang didapat), jadi tiap posisi dikoreksi dari data.
  const kg = rata.map((q) => (q.gol + 20) / (q.xg + 20)), ka = rata.map((q) => (q.umpan + 10) / (q.xa + 10));
  const out = new Map<number, Bakat>();
  for (const p of d.pemain) {
    const o = mentah.get(p.id)!, q = rata[p.pos], per = (k: 'xg' | 'xa' | 'sv' | 'kk' | 'dc' | 'bps') => (q.n ? q[k] / q.n : 0);
    // Harga awal musim adalah petunjuk terbaik untuk pemain yang menitnya masih sedikit.
    const mahal = q.n ? jepit(p.hargaAwal / (q.harga / q.n), 0.5, 2.5) ** 1.4 : 1;
    const rem = (k: Parameters<typeof per>[0], f = 1, K = A.remPemain) => (o[k] + K * per(k) * f) / (o.n + K);
    // Saat pemain sedang cedera, pekan absennya tidak dianggap sebagai kehilangan tempat.
    let ada = pekan.filter((g) => p.id <= r[g].maks && main.has(g + p.t));
    if (p.status !== 'a') { let i = ada.length; while (i && !r[ada[i - 1]].p[p.id]) i--; if (i) ada = ada.slice(0, i); }
    let W = 0, m = 0, s = 0, L = 0, N = 0;
    const akhir = ada.at(-1) ?? 0;
    for (const g of ada) {
      const c = r[g].p[p.id], w = 0.5 ** ((akhir - g) / A.paruhMenit);
      W += w;
      if (!c) continue;
      if (c[1]) { m += w; N += w; L += w * Math.min(90, c[0] / Math.max(1, c[1])); } else s += w;
    }
    const K = A.remMenit, awal = p.pos === 1 ? 0.2 : jepit((p.hargaAwal - 3.8) * 0.18, 0.1, 0.75);
    const mulai = (m + K * awal) / (W + K);
    out.set(p.id, {
      p, xg: kg[p.pos] * rem('xg', p.pos === 1 ? 1 : mahal), xa: ka[p.pos] * rem('xa', p.pos === 1 ? 1 : mahal), sv: rem('sv'), kk: rem('kk'), dc: rem('dc', 1, 3), bps: rem('bps'),
      mulai, masuk: p.pos === 1 ? 0 : jepit((s + K * 0.25) / Math.max(0.15, W - m + K), 0, 0.95), lama: jepit((L + 2 * 80) / (N + 2), 50, 90),
    });
  }
  return out;
}

const BULAN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Faktor kesiapan pada GW ke-i dari sekarang. Kabar "Expected back 10 Jan" dibaca sebagai tanggal kembali. */
export function kesiapan(p: Pick<Pemain, 'status' | 'peluang' | 'kabar'>, i: number, ko: string | null, kini = Date.now()): number {
  if ('un'.includes(p.status)) return 0;
  const c = p.peluang == null ? (p.status === 'a' ? 1 : 0) : p.peluang / 100, m = /(\d{1,2}) (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.exec(p.kabar);
  if (c >= 1 || (p.status === 'a' && p.peluang == null)) return 1;
  if (m && c === 0) {
    const t = new Date(kini); let k = Date.UTC(t.getUTCFullYear(), BULAN.indexOf(m[2].toLowerCase()), +m[1]);
    if (k < kini - 60 * 864e5) k = Date.UTC(t.getUTCFullYear() + 1, BULAN.indexOf(m[2].toLowerCase()), +m[1]);
    if (!ko || Date.parse(ko) < k) return 0;
    const pekan = (Date.parse(ko) - k) / 6048e5;
    return p.status === 's' ? 1 : pekan < 1 ? 0.55 : pekan < 2 ? 0.8 : 0.95;
  }
  if (i === 0) return c;
  return c === 0 ? [0, 0.1, 0.25, 0.4, 0.5, 0.6][Math.min(i, 5)] : c + (0.95 - c) * (1 - 0.5 ** i);
}

type Peserta = Bakat & { ps: number; pm: number };
/** Peluang starter satu tim digeser bersama sampai jumlahnya 1 kiper dan 10 pemain lain. */
function susun(b: Bakat[], siap: (p: Pemain) => number): Peserta[] {
  const out = b.map((x) => { const f = siap(x.p); return { ...x, ps: jepit(x.mulai, 0.001, 0.985) * f, pm: x.masuk * f }; }).filter((x) => x.ps + x.pm > 0.01);
  for (const [grup, mau] of [[out.filter((x) => x.p.pos === 1), 1], [out.filter((x) => x.p.pos > 1), 10]] as const) {
    if (grup.length <= mau) continue;
    const g = (x: Peserta, s: number) => { const batas = Math.max(x.ps, siap(x.p) * 0.985), q = jepit(x.ps / batas, 0.001, 0.999); return batas / (1 + ((1 - q) / q) * Math.exp(-s)); };
    let a = -8, z = 8;
    for (let i = 0; i < 40; i++) { const s = (a + z) / 2; if (grup.reduce((j, x) => j + g(x, s), 0) > mau) z = s; else a = s; }
    // Hanya digeser sebagian: jumlah yang meleset sering karena data menitnya, bukan karena tempatnya benar-benar kosong.
    for (const x of grup) x.ps = g(x, jepit(a, -2, 1.2));
  }
  return out;
}

type Tumpuk = { poin: Float32Array; g: number; a: number; cs: number; dc: number; main: number; r: Float64Array };

function mainkan(kd: Peserta[], td: Peserta[], lam: [number, number], N: number, R: () => number, hasil: Map<number, Tumpuk>, A: Atur, rataGol: number) {
  const normal = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283185307 * R());
  const poisson = (l: number) => { if (l <= 0) return 0; const e = Math.exp(-l); let k = 0, p = R(); while (p > e) { k++; p *= R(); } return k; };
  const sisi = [kd, td].map((s) => ({ s, dari: new Float32Array(s.length), ke: new Float32Array(s.length), g: new Uint8Array(s.length), a: new Uint8Array(s.length), gol: [] as number[] }));
  const T = sisi.map((x) => x.s.map((y) => hasil.get(y.p.id)!));
  const pilih = (x: (typeof sisi)[number], t: number, k: 'xg' | 'xa', bukan: number) => {
    let j = 0;
    for (let i = 0; i < x.s.length; i++) if (i !== bukan && x.dari[i] <= t && t < x.ke[i]) j += x.s[i][k];
    let u = R() * j;
    for (let i = 0; i < x.s.length; i++) if (i !== bukan && x.dari[i] <= t && t < x.ke[i]) { u -= x.s[i][k]; if (u <= 0) return i; }
    return -1;
  };
  for (let n = 0; n < N; n++) {
    for (let q = 0; q < 2; q++) {
      const x = sisi[q];
      x.g.fill(0); x.a.fill(0); x.gol.length = 0;
      for (let i = 0; i < x.s.length; i++) {
        const y = x.s[i], u = R();
        if (u < y.ps) { x.dari[i] = 0; x.ke[i] = y.lama >= 89 || R() < (y.lama - 62) / 28 ? 90 : jepit(68 + 10 * normal(), 20, 89); }
        else if (u < y.ps + (1 - y.ps) * y.pm) { x.dari[i] = jepit(68 + 10 * normal(), 40, 89); x.ke[i] = 90; }
        else { x.dari[i] = 99; x.ke[i] = 0; }
      }
      const jg = poisson(lam[q]);
      for (let k = 0; k < jg; k++) {
        const t = R() * 90; x.gol.push(t);
        if (R() < 0.03) continue; // gol bunuh diri lawan
        const s = pilih(x, t, 'xg', -1);
        if (s < 0) continue;
        x.g[s]++;
        if (R() < 0.86) { const z = pilih(x, t, 'xa', s); if (z >= 0) x.a[z]++; }
      }
    }
    const puncak: [number, Tumpuk, number][] = [[-99, T[0][0], 0], [-99, T[0][0], 0], [-99, T[0][0], 0]];
    for (let q = 0; q < 2; q++) {
      const x = sisi[q], lawan = sisi[1 - q].gol, tekan = lam[1 - q] / rataGol;
      for (let i = 0; i < x.s.length; i++) {
        const m = x.ke[i] - x.dari[i];
        if (m <= 0) continue;
        const y = x.s[i], pos = y.p.pos, h = T[q][i], bagian = m / 90;
        let bobol = 0;
        for (const t of lawan) if (t >= x.dari[i] && t < x.ke[i]) bobol++;
        const cs = m >= 60 && !bobol;
        const tambah = (k: number, v: number) => { if (v) { poin += v; h.r[k] += v; } };
        let poin = 0;
        tambah(0, m >= 60 ? 2 : 1); tambah(1, x.g[i] * GOL[pos]); tambah(2, x.a[i] * 3); tambah(3, cs ? CS[pos] : 0);
        if (pos <= 2) tambah(4, -Math.floor(bobol / 2));
        if (pos === 1) tambah(5, Math.floor(poisson(y.sv * bagian * (0.4 + 0.6 * tekan)) / 3));
        else { const mu = y.dc * bagian; if (mu + Math.sqrt(mu * (1 + mu / 9)) * normal() >= (pos === 2 ? 9.5 : 11.5)) { tambah(6, 2); h.dc++; } }
        if (R() < y.kk * bagian) tambah(7, -1);
        h.poin[n] += poin; h.main++;
        if (x.g[i]) h.g++; if (x.a[i]) h.a++; if (cs) h.cs++;
        const bps = y.bps * bagian + BPS_GOL[pos] * x.g[i] + 9 * x.a[i] + (pos <= 2 ? (cs ? 12 : 0) - 4 * bobol : 0) + A.sebarBps * Math.sqrt(bagian) * normal();
        if (bps > puncak[0][0]) { puncak[2] = puncak[1]; puncak[1] = puncak[0]; puncak[0] = [bps, h, n]; }
        else if (bps > puncak[1][0]) { puncak[2] = puncak[1]; puncak[1] = [bps, h, n]; }
        else if (bps > puncak[2][0]) puncak[2] = [bps, h, n];
      }
    }
    puncak.forEach((b, i) => { if (b[0] > -99) { b[1].poin[n] += 3 - i; b[1].r[8] += 3 - i; } });
  }
}

/** Proyeksi mulai GW `dari` sebanyak `n` pekan, hanya dari data sebelum GW itu. */
export function proyeksikan(d: Fpl, r: Riwayat, dari: number, n = 6, opsi: { atur?: Atur; ulang?: number; kini?: number; abaikanKabar?: boolean } = {}): Map<number, Proyeksi> {
  const A = opsi.atur ?? ATUR, K = kekuatanTim(d, r, dari, A), B = bakatPemain(d, r, dari, A), out = new Map<number, Proyeksi>();
  for (const p of d.pemain) out.set(p.id, { xp: [], p10: 0, zonk: 100, main: 0, alasan: [], rinci: SUMBER_POIN.map(() => 0), siap: [] });
  const bulat = (x: number, y = 100) => Math.round(x * y) / y;
  for (let i = 0; i < n; i++) {
    const gw = dari + i, N = Math.round((opsi.ulang ?? 6000) / (i ? 4 : 1)), R = acakan(gw * 7919 + 17), laga = d.laga.filter((l) => l.gw === gw);
    if (gw > 38) break;
    const jumlah = new Map<number, Tumpuk>(d.pemain.map((p) => [p.id, { poin: new Float32Array(N), g: 0, a: 0, cs: 0, dc: 0, main: 0, r: new Float64Array(SUMBER_POIN.length) }]));
    for (const l of laga) {
      const lam = golLaga(K, d, l.h, l.a, A), siap = (p: Pemain) => (opsi.abaikanKabar ? 1 : kesiapan(p, i, l.ko, opsi.kini));
      const s = (t: string) => susun([...B.values()].filter((x) => x.p.t === t), siap), kd = s(l.h), td = s(l.a);
      const sebelum = i === 0 ? new Map([...kd, ...td].map((x) => { const h = jumlah.get(x.p.id)!; return [x.p.id, [h.g, h.a, h.cs, h.dc]]; })) : null;
      mainkan(kd, td, lam, N, R, jumlah, A, (K.kandang + K.tandang) / 2);
      if (sebelum) for (const x of [...kd, ...td]) {
        const h = jumlah.get(x.p.id)!, z = sebelum.get(x.p.id)!, di = x.p.t === l.h, pr = (v: number) => Math.round((100 * v) / N);
        out.get(x.p.id)!.alasan.push({ lawan: di ? l.a : l.h, kandang: di, gol: bulat(lam[di ? 0 : 1]), pg: pr(h.g - z[0]), pa: pr(h.a - z[1]), pcs: pr(h.cs - z[2]), pdc: pr(h.dc - z[3]) });
        out.get(x.p.id)!.main = Math.round(100 * x.ps);
      }
    }
    for (const p of d.pemain) {
      const o = out.get(p.id)!, h = jumlah.get(p.id)!.poin;
      let j = 0, t = 0, z = 0;
      for (const x of h) { j += x; if (x >= 10) t++; if (x <= 3) z++; }
      o.xp.push(bulat(j / N));
      if (i < 3) { const l = laga.find((l) => l.h === p.t || l.a === p.t); o.siap.push(l ? Math.round(100 * (opsi.abaikanKabar ? 1 : kesiapan(p, i, l.ko, opsi.kini))) : -1); }
      if (i === 0) { o.p10 = bulat((100 * t) / N, 10); o.zonk = Math.round((100 * z) / N); o.rinci = [...jumlah.get(p.id)!.r].map((x) => bulat(x / N)); }
    }
  }
  return out;
}

export const SERI = 0.3;
/** Dihitung dalam seperseratus poin, supaya selisih tepat 0,30 tidak terbaca 0,2999. */
export const seri = (atas: number, bawah: number) => Math.round((atas - bawah) * 100) < SERI * 100;
/** Poin harapan tertinggi menang. Kalau selisihnya di bawah 0,3 poin itu praktis seri, dan peluang 10+ yang menentukan. */
export function urutLettura<T extends { ep: number; p10: number }>(a: T[]): T[] {
  const sisa = a.slice().sort((x, y) => y.ep - x.ep || y.p10 - x.p10), out: T[] = [];
  while (sisa.length) {
    let b = 0;
    for (let i = 1; i < sisa.length && seri(sisa[0].ep, sisa[i].ep); i++) if (sisa[i].p10 > sisa[b].p10) b = i;
    out.push(...sisa.splice(b, 1));
  }
  return out;
}
