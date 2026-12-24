import type { Fpl, Pemain, Skuad } from './fpl.ts';
import { seri, urutLettura } from './proyeksi.ts';

/** Transfer gratis yang disimpan dianggap bernilai segini, dan hit −4 baru layak kalau untungnya melewati batas ini. */
export const NILAI_SIMPAN = 1.2, BATAS_HIT = 6;
export const NAMA_CHIP: Record<string, string> = { wildcard: 'Wildcard', freehit: 'Free Hit', bboost: 'Bench Boost', '3xc': 'Triple Captain' };
/** Chip yang masih bisa dipakai setelah enam pekan yang terlihat baru disarankan kalau nilainya memang tinggi. */
const CUKUP: Record<string, number> = { '3xc': 8.5, bboost: 17, freehit: 14, wildcard: 12 };
export const LAMA_GW = 5;
const LAMA = LAMA_GW, KOUTA = [0, 2, 5, 5, 3], WAJIB = [0, 1, 3, 2, 1];

export const jumlahXp = (p: Pemain, n = LAMA) => p.xp.slice(0, n).reduce((s, x) => s + x, 0);

/** Susunan terbaik satu pekan: isi dulu jumlah wajib tiap posisi, lalu empat pemain terbaik sisanya. */
export function susunan(skuad: Pemain[], i = 0): { xi: Pemain[]; cadangan: Pemain[]; xp: number; kapten: number } {
  const v = (p: Pemain) => p.xp[i] ?? 0, xi: Pemain[] = [], sisa: Pemain[] = [], cad: Pemain[] = [];
  for (const q of [1, 2, 3, 4]) { const a = skuad.filter((p) => p.pos === q).sort((x, y) => v(y) - v(x)); xi.push(...a.slice(0, WAJIB[q])); (q === 1 ? cad : sisa).push(...a.slice(WAJIB[q])); }
  sisa.sort((x, y) => v(y) - v(x));
  xi.push(...sisa.slice(0, 4));
  return { xi: xi.sort((a, b) => a.pos - b.pos || v(b) - v(a)), cadangan: [...cad, ...sisa.slice(4)], xp: xi.reduce((s, p) => s + v(p), 0), kapten: xi.reduce((m, p) => Math.max(m, v(p)), 0) };
}
/** Versi cepat dari susunan(): poin XI ditambah kapten. Dipanggil ratusan ribu kali saat mencari transfer. */
function nilaiPekan(s: Pemain[], i: number): number {
  let g = 0, kap = 0, jum = 0;
  const lain: number[] = [], w = [[], [], [], [], []] as number[][];
  for (const p of s) { const x = p.xp[i] ?? 0; if (p.pos === 1) { if (x > g) g = x; } else w[p.pos].push(x); }
  for (const q of [2, 3, 4]) { const a = w[q].sort((x, y) => y - x); for (let k = 0; k < a.length; k++) if (k < WAJIB[q]) jum += a[k]; else lain.push(a[k]); if ((a[0] ?? 0) > kap) kap = a[0]; }
  lain.sort((x, y) => y - x);
  return g + jum + (lain[0] ?? 0) + (lain[1] ?? 0) + (lain[2] ?? 0) + (lain[3] ?? 0) + Math.max(kap, g);
}
export function nilaiSkuad(s: Pemain[], dari = 0, n = LAMA): number { let j = 0; for (let i = dari; i < dari + n; i++) j += nilaiPekan(s, i); return j; }

export type Gerak = { keluar: Pemain[]; masuk: Pemain[]; untung: number };
const hitungKlub = (s: Pemain[]) => { const m = new Map<string, number>(); for (const p of s) m.set(p.t, (m.get(p.t) ?? 0) + 1); return m; };
const muat = (s: Pemain[]) => [...hitungKlub(s).values()].every((n) => n <= 3);
const tukar = (s: Pemain[], a: Pemain[], b: Pemain[]) => s.map((p) => { const k = a.indexOf(p); return k < 0 ? p : b[k]; });
const bul = (x: number) => Math.round(x * 100) / 100;

/** Semua transfer tunggal yang terjangkau, dan transfer ganda dari calon terbaik. */
export function cariTransfer(d: Fpl, skuad: Pemain[], jual: Record<number, number>, bank: number, dari = 0): { tunggal: Gerak[]; ganda: Gerak[] } {
  const n = LAMA - dari, N = (s: Pemain[]) => nilaiSkuad(s, dari, n), jumlahXp = (p: Pemain) => p.xp.slice(dari, LAMA).reduce((s, x) => s + x, 0);
  const punya = new Set(skuad.map((p) => p.id)), dasar = N(skuad), harga = (p: Pemain) => jual[p.id] ?? p.harga;
  const calon = [0, 1, 2, 3, 4].map((q) => d.pemain.filter((p) => p.pos === q && !punya.has(p.id) && jumlahXp(p) > 3).sort((a, b) => jumlahXp(b) - jumlahXp(a)));
  const tunggal: Gerak[] = [];
  for (const o of skuad) {
    const boleh = calon[o.pos].filter((p) => p.harga <= harga(o) + bank + 1e-6).slice(0, 25);
    for (const p of boleh) { const s = tukar(skuad, [o], [p]); if (muat(s)) tunggal.push({ keluar: [o], masuk: [p], untung: bul(N(s) - dasar) }); }
  }
  // Ganda: calon mahal boleh dibiayai oleh penurunan harga di posisi lain. Disaring dulu dengan selisih poin mentah.
  const kasar: { o: Pemain[]; m: Pemain[]; v: number }[] = [], pilih = (o: Pemain) => { const a = calon[o.pos]; return [...new Set([...a.slice(0, 14), ...a.filter((p) => p.harga <= harga(o)).slice(0, 8)])]; };
  for (let i = 0; i < skuad.length; i++) for (let j = i + 1; j < skuad.length; j++) {
    const [a, b] = [skuad[i], skuad[j]], dana = harga(a) + harga(b) + bank + 1e-6, B = pilih(b);
    for (const x of pilih(a)) for (const y of B) if (x !== y && x.harga + y.harga <= dana) { const v = jumlahXp(x) + jumlahXp(y) - jumlahXp(a) - jumlahXp(b); if (v > 1) kasar.push({ o: [a, b], m: [x, y], v }); }
  }
  const ganda = kasar.sort((a, b) => b.v - a.v).slice(0, 900).flatMap(({ o, m }) => { const s = tukar(skuad, o, m); return muat(s) ? [{ keluar: o, masuk: m, untung: bul(N(s) - dasar) }] : []; });
  const urut = (a: Gerak, b: Gerak) => b.untung - a.untung;
  return { tunggal: tunggal.sort(urut), ganda: ganda.sort(urut).slice(0, 12) };
}

export type SkuadBaru = { semua: Pemain[]; xi: Pemain[]; cadangan: Pemain[]; harga: number; nilai: number; formasi: string };
/**
 * Lima belas pemain terbaik dalam batas dana dan tiga pemain per klub, untuk pekan `dari` sepanjang `n` pekan.
 * Mulai dari beberapa skuad awal (nilai dikurangi harga dengan bobot berbeda), lalu diperbaiki dengan menukar satu dan dua pemain sampai tidak ada yang lebih baik.
 */
export function skuadTerbaik(d: Fpl, dana: number, dari: number, n = 1): SkuadBaru | null {
  const nilai = new Map(d.pemain.map((p) => [p.id, p.xp.slice(dari, dari + n).reduce((s, x) => s + x, 0)])), v = (p: Pemain) => nilai.get(p.id)!;
  const pos = [0, 1, 2, 3, 4].map((q) => {
    const a = d.pemain.filter((p) => p.pos === q && !'un'.includes(p.status)).sort((x, y) => v(y) - v(x) || x.harga - y.harga), out: Pemain[] = [];
    // Pemain yang kalah nilai dan kalah harga dari lima pemain lain tidak mungkin terpakai.
    for (const p of a) { let k = 0; for (const o of out) if (o.harga <= p.harga) k++; if (k < 5) out.push(p); }
    const murah = d.pemain.filter((p) => p.pos === q && !'un'.includes(p.status)).sort((x, y) => x.harga - y.harga || v(y) - v(x)).slice(0, 6);
    return [...new Set([...out, ...murah])];
  });
  const biaya = (s: Pemain[]) => s.reduce((j, p) => j + p.harga, 0), F = (s: Pemain[]) => nilaiSkuad(s, dari, n) + 0.02 * s.reduce((j, p) => j + v(p), 0);
  let baik: Pemain[] | null = null, top = -Infinity;
  const mulai: { s: Pemain[]; f: number }[] = [];
  for (let l = 0; l <= 3; l += 0.15) for (const f of [[1, 3, 4, 3], [1, 4, 4, 2], [1, 3, 5, 2], [1, 5, 4, 1], [1, 5, 3, 2], [2, 5, 5, 3]]) {
    const s: Pemain[] = [], klub = new Map<string, number>(), masuk = (p: Pemain) => { if (s.includes(p) || (klub.get(p.t) ?? 0) >= 3) return false; s.push(p); klub.set(p.t, (klub.get(p.t) ?? 0) + 1); return true; };
    for (const q of [1, 2, 3, 4]) { let k = 0; for (const p of pos[q].slice().sort((a, b) => v(b) - l * n * b.harga * 0.4 - (v(a) - l * n * a.harga * 0.4))) if (k < f[q - 1] && masuk(p)) k++; }
    for (const q of [1, 2, 3, 4]) { let k = s.filter((p) => p.pos === q).length; for (const p of pos[q].slice().sort((a, b) => a.harga - b.harga || v(b) - v(a))) if (k < KOUTA[q] && masuk(p)) k++; }
    if (s.length === 15 && biaya(s) <= dana + 1e-6) mulai.push({ s, f: F(s) });
  }
  const kunci = new Set<string>();
  for (const m of mulai.sort((a, b) => b.f - a.f)) {
    if (kunci.size >= 4) break;
    const k = m.s.map((p) => p.id).sort().join(); if (kunci.has(k)) continue; kunci.add(k);
    let { s, f } = m;
    for (let putaran = 0; putaran < 40; putaran++) {
      const sisa = dana - biaya(s) + 1e-6, klub = hitungKlub(s), ada = new Set(s.map((p) => p.id));
      let calon: Pemain[] | null = null, cf = f + 1e-6;
      for (const o of s) for (const p of pos[o.pos]) if (!ada.has(p.id) && p.harga - o.harga <= sisa && (p.t === o.t || (klub.get(p.t) ?? 0) < 3)) { const t = tukar(s, [o], [p]), x = F(t); if (x > cf) { cf = x; calon = t; } }
      if (!calon) {
        const dua: { o: Pemain[]; m: Pemain[]; g: number }[] = [];
        for (let i = 0; i < 15; i++) for (let j = i + 1; j < 15; j++) for (const x of pos[s[i].pos]) if (!ada.has(x.id)) for (const y of pos[s[j].pos]) if (!ada.has(y.id) && x !== y && x.harga + y.harga - s[i].harga - s[j].harga <= sisa) { const g = v(x) + v(y) - v(s[i]) - v(s[j]); if (g > -1.5 * n) dua.push({ o: [s[i], s[j]], m: [x, y], g }); }
        for (const { o, m } of dua.sort((a, b) => b.g - a.g).slice(0, 1500)) { const t = tukar(s, o, m); if (!muat(t)) continue; const x = F(t); if (x > cf) { cf = x; calon = t; } }
      }
      if (!calon) break;
      s = calon; f = cf;
    }
    if (f > top) { top = f; baik = s; }
  }
  if (!baik) return null;
  const { xi, cadangan } = susunan(baik, dari), c = (q: number) => xi.filter((p) => p.pos === q).length;
  return { semua: baik, xi, cadangan, harga: bul(biaya(baik)), nilai: bul(nilaiSkuad(baik, dari, n)), formasi: `${c(2)}-${c(3)}-${c(4)}` };
}

export type BarisChip = { gw: number; tc: number; kapten: string; bb: number; fh: number | null };
export type Saran = {
  sesudah: Pemain[]; gerak: Gerak | null; /** Saat Free Hit dipakai: transfer terbaik untuk pekan sesudahnya, dihitung tanpa pekan ini. */ nanti: Gerak | null; hit: number; tunggal: Gerak[]; ganda: Gerak[]; harapan: number;
  chip: { tersisa: { nama: string; sampai: number }[]; rencana: Record<string, number>; baris: BarisChip[]; kini: string | null; tahan: string[] };
  freehit: SkuadBaru | null; wildcard: { skuad: SkuadBaru; untung: number; perlu: number; kini: boolean } | null;
  xi: Pemain[]; cadangan: Pemain[]; kapten: Pemain[]; seri: Pemain[]; rencana: number;
};

/** Chip yang jendelanya sedang terbuka dan belum dipakai di jendela itu. */
export const chipTersisa = (d: Fpl, dipakai: { nama: string; gw: number }[]) => d.chip.filter((c) => d.gw != null && c.mulai <= d.gw && d.gw <= c.sampai && !dipakai.some((x) => x.nama === c.nama && x.gw >= c.mulai && x.gw <= c.sampai)).map((c) => ({ nama: c.nama, sampai: c.sampai }));

/** Semua keputusan pekan ini untuk satu skuad. */
export function saran(d: Fpl, s: Pick<Skuad, 'xi' | 'cadangan' | 'bank' | 'jual' | 'ft' | 'chip'>): Saran {
  const skuad = [...s.xi, ...s.cadangan], { tunggal, ganda } = cariTransfer(d, skuad, s.jual, s.bank), satu = tunggal[0], dua = ganda[0], dasar1 = satu ? Math.max(0, satu.untung) : 0;
  let gerak: Gerak | null = satu && satu.untung >= NILAI_SIMPAN ? satu : null, hit = 0;
  if (dua && s.ft >= 2 && dua.untung >= 2 * NILAI_SIMPAN && dua.untung - dasar1 >= NILAI_SIMPAN) gerak = dua;
  else if (dua && s.ft < 2 && dua.untung - dasar1 > BATAS_HIT) { gerak = dua; hit = 4; }
  const sesudah = gerak ? tukar(skuad, gerak.keluar, gerak.masuk) : skuad, dana = skuad.reduce((j, p) => j + (s.jual[p.id] ?? p.harga), 0) + s.bank;
  const tersisa = chipTersisa(d, s.chip), ada = (n: string) => tersisa.find((c) => c.nama === n), gw = d.gw ?? 0, panjang = Math.min(6, 39 - gw);

  const baris: BarisChip[] = [], bebas = new Map<number, SkuadBaru>();
  for (let i = 0; i < panjang; i++) {
    const u = susunan(sesudah, i), kap = u.xi.reduce((a, p) => ((p.xp[i] ?? 0) > (a.xp[i] ?? 0) ? p : a)), f = ada('freehit') && gw + i <= ada('freehit')!.sampai ? skuadTerbaik(d, dana, i) : null;
    if (f) bebas.set(i, f);
    baris.push({ gw: gw + i, tc: bul(u.kapten), kapten: kap.n, bb: bul(u.cadangan.reduce((j, p) => j + (p.xp[i] ?? 0), 0)), fh: f ? bul(f.nilai - nilaiPekan(sesudah, i)) : null });
  }
  // Tiap chip dipasang di pekan berbeda supaya jumlah nilainya terbesar.
  const kolom = (c: string, b: BarisChip) => (c === '3xc' ? b.tc : c === 'bboost' ? b.bb : b.fh ?? 0), antre = tersisa.filter((c) => c.nama !== 'wildcard'), akhir = gw + panjang - 1;
  let rencana: Record<string, number> = {}, top = 0;
  const coba = (k: number, pakai: Record<string, number>, j: number) => {
    if (j > top) { top = j; rencana = { ...pakai }; }
    if (k >= antre.length) return;
    const c = antre[k];
    coba(k + 1, pakai, j);
    for (const b of baris) if (b.gw <= c.sampai && !Object.values(pakai).includes(b.gw)) { const x = kolom(c.nama, b); if (x > 0 && (c.sampai <= akhir || x >= CUKUP[c.nama])) coba(k + 1, { ...pakai, [c.nama]: b.gw }, j + x); }
  };
  coba(0, {}, 0);

  let wildcard: Saran['wildcard'] = null;
  const wc = ada('wildcard');
  if (wc) { const b = skuadTerbaik(d, dana, 0, LAMA); if (b) { const perlu = wc.sampai === gw ? 4 : wc.sampai <= akhir ? 8 : CUKUP.wildcard, untung = bul(b.nilai - nilaiSkuad(sesudah)); wildcard = { skuad: b, untung, perlu, kini: untung >= perlu }; } }
  let kini = Object.keys(rencana).find((c) => rencana[c] === gw) ?? null;
  if (wildcard?.kini) { if (kini) delete rencana[kini]; kini = 'wildcard'; }

  const nanti = kini === 'freehit' ? cariTransfer(d, skuad, s.jual, s.bank, 1).tunggal.find((g) => g.untung >= NILAI_SIMPAN) ?? null : null;
  const freehit = kini === 'freehit' ? bebas.get(0)! : null, pakai = freehit?.semua ?? (kini === 'wildcard' ? wildcard!.skuad.semua : sesudah), u = susunan(pakai), kapten = urutLettura(u.xi), atas = u.xi.reduce((a, p) => (p.ep > a.ep ? p : a));
  const praktis = u.xi.filter((p) => seri(atas.ep, p.ep)).sort((a, b) => b.ep - a.ep);
  const rencanaXp = u.xp + kapten[0].ep * (kini === '3xc' ? 2 : 1) + (kini === 'bboost' ? u.cadangan.reduce((j, p) => j + p.ep, 0) : 0) - (freehit || kini === 'wildcard' ? 0 : hit);
  return {
    sesudah, gerak, nanti, hit, tunggal, ganda, harapan: bul(nilaiPekan(sesudah, 0)), chip: { tersisa, rencana, baris, kini, tahan: antre.filter((c) => !rencana[c.nama]).map((c) => c.nama) },
    freehit, wildcard, xi: u.xi, cadangan: u.cadangan, kapten: kapten.slice(0, 6), seri: praktis.length > 1 ? praktis : [], rencana: bul(rencanaXp),
  };
}

/* ---------- Jalan ke target ---------- */
const TARGET = 100000;
/** Peluang di bawah kurva normal. */
export function normal(z: number): number { const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2)), e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp((-z * z) / 2); return z >= 0 ? (1 + e) / 2 : (1 - e) / 2; }
export type RiwayatGw = { gw: number; poin: number; total: number; peringkat: number };
export type Garis = { r: number; t: number };
export type Jalur = { target: number; gw: number; sisa: number; mu: number; sd: number; laju: number[]; baris: (Garis & { kurang: number; perlu: number; peluang: number[] })[]; seri: (RiwayatGw & { rata: number })[]; target1: number };
export function jalur(d: Fpl, riwayat: RiwayatGw[], garis: Garis[]): Jalur | null {
  const akhir = riwayat.at(-1), punya = garis.filter((g) => g.r >= TARGET).sort((a, b) => b.r - a.r);
  if (!akhir || !punya.length || akhir.gw >= 38) return null;
  const seriGw = riwayat.map((x) => ({ ...x, rata: d.rata[x.gw] ?? 0 })), beda = seriGw.map((x) => x.poin - x.rata), n = beda.length, mu = beda.reduce((s, x) => s + x, 0) / n, sd = n > 3 ? Math.sqrt(beda.reduce((s, x) => s + (x - mu) ** 2, 0) / (n - 1)) : 12;
  const sisa = 38 - akhir.gw, dunia = seriGw.reduce((s, x) => s + x.rata, 0), laju = [3, 6, 9, 12, 15];
  // Keunggulan garis atas rata-rata dunia tumbuh lebih lambat dari jumlah pekan, karena sebagian keunggulan itu keberuntungan.
  const naik = (38 / akhir.gw) ** 0.8 - 1;
  return {
    target: TARGET, gw: akhir.gw, sisa, mu: bul(mu), sd: bul(sd), laju, seri: seriGw, target1: bul((punya.at(-1)!.t - dunia) / akhir.gw),
    baris: punya.map((g) => { const perlu = g.t - akhir.total + Math.max(0, g.t - dunia) * naik; return { ...g, kurang: g.t - akhir.total, perlu: bul(perlu / sisa), peluang: laju.map((m) => Math.round(1000 * normal((m * sisa - perlu) / (sd * Math.sqrt(sisa)))) / 10) }; }),
  };
}

/* ---------- Aset mentereng ---------- */
export type Vonis = 'beli' | 'jual' | 'tahan' | 'pantau' | 'mahal' | 'jangan';
export type Aset = { p: Pemain; punya: boolean; poin6: number; terbesar: number; vonis: Vonis | null; untung: number | null; dengan: Pemain | null; kurang: number; penuh: boolean; tanda: Set<string> };
/** Pemain yang paling ramai: poin enam laga terakhir terbesar dan yang paling banyak dibeli pekan ini. */
export function aset(d: Fpl, s: (Pick<Skuad, 'jual' | 'bank'> & { semua: Pemain[] }) | null, n = 12): Aset[] {
  const enam = (p: Pemain) => p.akhir.reduce<number>((j, x) => j + (x ?? 0), 0), pilih = new Set([...d.pemain].sort((a, b) => enam(b) - enam(a)).slice(0, Math.ceil(n * 0.6)));
  for (const p of [...d.pemain].sort((a, b) => b.masuk - a.masuk)) { if (pilih.size >= n) break; pilih.add(p); }
  const dasar = s ? nilaiSkuad(s.semua) : 0, harga = (p: Pemain) => s?.jual[p.id] ?? p.harga;
  return [...pilih].map((p): Aset => {
    const punya = !!s?.semua.some((x) => x.id === p.id), poin6 = enam(p), terbesar = Math.max(0, ...p.akhir.map((x) => x ?? 0)), tanda = new Set<string>(), depan = (d.golTim[p.t] ?? []).slice(0, LAMA).filter((x) => x >= 0), rata = depan.length ? depan.reduce((j, x) => j + x, 0) / depan.length : 0, lalu = d.golLalu[p.t] ?? 0;
    if (p.luck >= 6) tanda.add('untung'); else if (p.xgi6 - p.gi6 >= 1.5) tanda.add('sial');
    if (poin6 > 0 && terbesar >= 0.5 * poin6 && terbesar >= 10) tanda.add('satu');
    if (p.status !== 'a' || (p.peluang ?? 100) < 100) tanda.add('cedera');
    tanda.add(p.main >= 85 ? 'inti' : p.main < 70 ? 'menit' : 'cukup');
    if (rata && rata < lalu - 0.25) tanda.add('berat'); else if (rata > lalu + 0.25) tanda.add('ringan');
    let untung: number | null = null, dengan: Pemain | null = null, kurang = 0, penuh = false, vonis: Vonis | null = null;
    if (s) {
      const lawan = punya ? d.pemain.filter((x) => x.pos === p.pos && !s.semua.some((y) => y.id === x.id) && x.harga <= harga(p) + s.bank + 1e-6) : s.semua.filter((x) => x.pos === p.pos && p.harga <= harga(x) + s.bank + 1e-6);
      const cocok = lawan.map((x) => ({ x, t: tukar(s.semua, [punya ? p : x], [punya ? x : p]) })).filter((z) => muat(z.t));
      for (const z of cocok) { const u = bul(nilaiSkuad(z.t) - dasar); if (untung == null || u > untung) { untung = u; dengan = z.x; } }
      if (!punya && !lawan.length) kurang = bul(p.harga - s.bank - Math.max(...s.semua.filter((x) => x.pos === p.pos).map(harga)));
      penuh = !punya && !!lawan.length && !cocok.length;
      const rawan = tanda.has('cedera') || tanda.has('menit');
      vonis = punya ? (untung != null && untung >= NILAI_SIMPAN ? 'jual' : 'tahan') : kurang > 0 ? 'mahal' : untung == null || untung < 0 || rawan ? 'jangan' : untung >= NILAI_SIMPAN ? 'beli' : 'pantau';
    }
    return { p, punya, poin6, terbesar, vonis, untung, dengan, kurang, penuh, tanda };
  }).sort((a, b) => Number(b.punya) - Number(a.punya) || jumlahXp(b.p) - jumlahXp(a.p));
}
