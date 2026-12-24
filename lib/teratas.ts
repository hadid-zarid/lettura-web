import type { Fpl, Pemain } from './fpl.ts';
import { nilaiSkuad, type Garis } from './saran.ts';

const API = 'https://fantasy.premierleague.com/api', LIGA_DUNIA = 314;
/** Rangkuman 1.000 manajer teratas dunia di satu GW, dan poin manajer yang tepat berada di garis peringkat tertentu. */
export type Teratas = {
  gw: number; n: number; usai: boolean; poinMin: number; poinRata: number;
  /** Persen yang memiliki, dan persen yang menjadikannya kapten. */ punya: Record<string, number>; kapten: Record<string, number>;
  sisa: Record<string, number>; kapan: Record<string, [number, number] | null>; tanpaHit: number; hitRata: number; skuad: number[][]; garis: Garis[];
};
export const GARIS = [1000000, 500000, 250000, 100000];

/* eslint-disable @typescript-eslint/no-explicit-any */
async function api(j: string): Promise<any> {
  for (let i = 0; ; i++) try {
    const r = await fetch(API + j, { cache: 'no-store', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Lettura/1.0)' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`FPL menjawab HTTP ${r.status}`);
    return await r.json();
  } catch (e) { if (i) throw e; await new Promise((ok) => setTimeout(ok, 400)); }
}
const kolam = async <T, H>(a: T[], n: number, f: (x: T) => Promise<H>): Promise<H[]> => { const out: H[] = [], q = [...a]; await Promise.all(Array.from({ length: n }, async () => { for (let x = q.shift(); x !== undefined; x = q.shift()) { const h = await f(x).catch(() => null); if (h != null) out.push(h); } })); return out; };

type Manajer = { skuad: number[]; kapten: number; chip: { nama: string; gw: number }[]; hit: number };
export function rangkum(d: Pick<Fpl, 'chip'>, gw: number, M: Manajer[]): Pick<Teratas, 'n' | 'punya' | 'kapten' | 'sisa' | 'kapan' | 'tanpaHit' | 'hitRata' | 'skuad'> {
  const n = M.length || 1, persen = (x: number) => Math.round((1000 * x) / n) / 10, punya: Record<string, number> = {}, kapten: Record<string, number> = {}, berikut = gw + 1;
  for (const m of M) { for (const id of m.skuad) punya[id] = (punya[id] ?? 0) + 1; kapten[m.kapten] = (kapten[m.kapten] ?? 0) + 1; }
  for (const o of [punya, kapten]) for (const k of Object.keys(o)) o[k] = persen(o[k]);
  const sisa: Teratas['sisa'] = {}, kapan: Teratas['kapan'] = {};
  for (const c of d.chip.filter((c) => c.mulai <= berikut && berikut <= c.sampai)) {
    const w: Record<number, number> = {};
    let belum = 0;
    for (const m of M) { const x = m.chip.find((y) => y.nama === c.nama && y.gw >= c.mulai && y.gw <= c.sampai); if (x) w[x.gw] = (w[x.gw] ?? 0) + 1; else belum++; }
    const top = Object.entries(w).sort((a, b) => b[1] - a[1])[0];
    sisa[c.nama] = persen(belum); kapan[c.nama] = top ? [+top[0], persen(top[1])] : null;
  }
  return { n: M.length, punya, kapten, sisa, kapan, tanpaHit: persen(M.filter((m) => !m.hit).length), hitRata: Math.round((100 * M.reduce((s, m) => s + m.hit, 0)) / n) / 100, skuad: M.map((m) => m.skuad) };
}

export async function ambilTeratas(d: Fpl, batas = 40000): Promise<Teratas> {
  const gw = d.gwTerakhir;
  if (!gw) throw new Error('Belum ada GW yang berjalan.');
  const tutup = Date.now() + batas, halaman = (p: number) => api(`/leagues-classic/${LIGA_DUNIA}/standings/?page_standings=${p}`);
  const [hal, garis] = await Promise.all([
    kolam(Array.from({ length: 20 }, (_, i) => i + 1), 5, async (p) => (await halaman(p)).standings.results as any[]),
    kolam(GARIS, 4, async (r): Promise<Garis> => ({ r, t: (await halaman(r / 50)).standings.results.at(-1).total })),
  ]);
  const orang = hal.flat();
  if (!orang.length) throw new Error('Klasemen dunia FPL kosong.');
  const M = await kolam(orang, 20, async (o): Promise<Manajer | null> => {
    if (Date.now() > tutup) return null;
    const [p, h] = await Promise.all([api(`/entry/${o.entry}/event/${gw}/picks/`), api(`/entry/${o.entry}/history/`)]);
    return { skuad: p.picks.map((x: any) => x.element), kapten: p.picks.find((x: any) => x.is_captain)?.element, chip: h.chips.map((c: any) => ({ nama: c.name, gw: c.event })), hit: h.current.reduce((s: number, c: any) => s + c.event_transfers_cost / 4, 0) };
  });
  const isi = M.filter((m): m is Manajer => !!m);
  if (isi.length < 300) throw new Error(`Hanya ${isi.length} manajer teratas yang terbaca.`);
  const total = orang.map((o) => o.total);
  return { gw, usai: d.laga.filter((l) => l.gw === gw).every((l) => l.usai), poinMin: Math.min(...total), poinRata: Math.round(total.reduce((s, x) => s + x, 0) / total.length), garis: garis.sort((a, b) => b.r - a.r), ...rangkum(d, gw, isi) };
}
/** Perkiraan rata-rata poin 1.000 manajer teratas di GW berikutnya, kalau mereka tidak melakukan transfer. */
export function harapanTeratas(d: Fpl, t: Teratas): number {
  const P = new Map(d.pemain.map((p) => [p.id, p]));
  return Math.round((10 * t.skuad.reduce((s, a) => s + nilaiSkuad(a.map((id) => P.get(id)).filter((p): p is Pemain => !!p), 0, 1), 0)) / Math.max(1, t.skuad.length)) / 10;
}
