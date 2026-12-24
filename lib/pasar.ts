/**
 * Perkiraan gol dari odds pertandingan (ESPN, DraftKings). Odds sudah memuat hal yang belum terlihat di xG musim ini:
 * mutu skuad, cedera, dan pergantian pelatih. Laga yang belum punya odds dilewati.
 */
export type Pasar = Record<string, [number, number]>;
type LagaFpl = { gw: number | null; h: string; a: string; ko: string | null; usai: boolean };
type Odds = { h: number; d: number; a: number; ou: number; over: number; under: number };

const KODE: Record<string, string> = { MNC: 'MCI', MAN: 'MUN' }, bulat = (x: number) => Math.round(x * 100) / 100;
/** Odds Amerika menjadi peluang, masih termasuk untung bandar. */
const peluang = (m: number) => (m > 0 ? 100 / (m + 100) : -m / (100 - m));
const FAK = [1]; for (let i = 1; i < 13; i++) FAK[i] = FAK[i - 1] * i;
const po = (k: number, l: number) => (Math.exp(-l) * l ** k) / FAK[k];
function cari(a: number, z: number, terlaluKecil: (x: number) => boolean) { for (let i = 0; i < 40; i++) { const t = (a + z) / 2; if (terlaluKecil(t)) a = t; else z = t; } return (a + z) / 2; }

/** Jumlah gol dicocokkan dengan odds over/under, selisihnya dengan odds menang dan kalah. */
export function golDariOdds(o: Odds): [number, number] | null {
  const [h, d, a, ov, un] = [o.h, o.d, o.a, o.over, o.under].map(peluang);
  if (![h, d, a, ov, un, o.ou].every((x) => Number.isFinite(x) && x > 0) || o.ou > 7) return null;
  const mau = ov / (ov + un), selisih = (h - a) / (h + d + a);
  const T = cari(0.5, 7, (t) => { let u = 0; for (let k = 0; k <= Math.floor(o.ou); k++) u += po(k, t); return 1 - u < mau; });
  const s = cari(0.1 - T, T - 0.1, (x) => { let j = 0; for (let p = 0; p < 11; p++) for (let q = 0; q < 11; q++) if (p !== q) j += (p > q ? 1 : -1) * po(p, (T + x) / 2) * po(q, (T - x) / 2); return j < selisih; });
  return [bulat((T + s) / 2), bulat((T - s) / 2)];
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const ambil = async (u: string): Promise<any> => { const r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`ESPN menjawab HTTP ${r.status}`); return r.json(); };
async function kolam<T>(antre: T[], n: number, kerja: (x: T) => Promise<void>) { const q = [...antre]; await Promise.all(Array.from({ length: n }, async () => { for (let x = q.shift(); x !== undefined; x = q.shift()) await kerja(x).catch(() => {}); })); }

/** Laga selesai cukup diambil sekali (odds penutupan). Laga sampai 12 hari ke depan diperbarui tiap kali. */
export async function ambilPasar(laga: LagaFpl[], lama: Pasar = {}, kini = Date.now()): Promise<Pasar> {
  const kunci = new Set(laga.map((l) => l.h + l.a)), out: Pasar = Object.fromEntries(Object.entries(lama).filter(([k]) => kunci.has(k)));
  const perlu = laga.filter((l) => l.ko && (l.usai ? !out[l.h + l.a] : Date.parse(l.ko) < kini + 12 * 864e5)), hari = [...new Set(perlu.map((l) => l.ko!.slice(0, 10).replaceAll('-', '')))], mau = new Set(perlu.map((l) => l.h + l.a));
  const antre: { id: string; k: string }[] = [];
  await kolam(hari, 8, async (h) => {
    for (const e of (await ambil(`https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates=${h}`)).events ?? []) {
      const t = (di: string) => { const x = e.competitions[0].competitors.find((c: any) => c.homeAway === di)?.team.abbreviation; return KODE[x] ?? x; }, k = `${t('home')}${t('away')}`;
      if (mau.has(k)) antre.push({ id: String(e.id), k });
    }
  });
  await kolam(antre, 8, async ({ id, k }) => {
    const j = await ambil(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/eng.1/events/${id}/competitions/${id}/odds`);
    for (const x of j.items ?? []) { const g = golDariOdds({ h: x.homeTeamOdds?.moneyLine, d: x.drawOdds?.moneyLine, a: x.awayTeamOdds?.moneyLine, ou: x.overUnder, over: x.overOdds, under: x.underOdds }); if (g) { out[k] = g; break; } }
  });
  return out;
}
