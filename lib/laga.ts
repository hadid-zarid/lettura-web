import { KLUB, KLUB_UTAMA, kenaliKlub } from './klub.ts';

/** Jadwal, hasil, dan klasemen dari API publik ESPN. Klasemen Indonesia di sana masih musim lalu, jadi tidak diambil. */
const API = 'https://site.api.espn.com/apis/';
const KODE: Record<string, string> = { eng: 'eng.1', esp: 'esp.1', ita: 'ita.1', ger: 'ger.1', fra: 'fra.1' };
const LAIN: Record<string, string> = { Deportivo: 'deportivo-a-coruna', 'Stade Rennais': 'rennes', Internazionale: 'inter-milan' };
const LOMBA: Record<string, string> = { 'afc.asian.cup': 'Piala Asia', 'fifa.friendly': 'Uji coba', 'fifa.worldq.afc': 'Kualifikasi Piala Dunia', 'aff.championship': 'Piala AFF' };
const NEGARA: Record<string, string> = { Japan: 'Jepang', Thailand: 'Thailand', 'South Korea': 'Korea Selatan', 'Saudi Arabia': 'Arab Saudi', Singapore: 'Singapura', Philippines: 'Filipina', Iraq: 'Irak', Jordan: 'Yordania', Lebanon: 'Lebanon', Australia: 'Australia', China: 'Tiongkok', 'United Arab Emirates': 'Uni Emirat Arab', Syria: 'Suriah', Cambodia: 'Kamboja', 'North Korea': 'Korea Utara', 'New Zealand': 'Selandia Baru', Russia: 'Rusia' };

export type Sisi = { nama: string; k: string | null; logo: string | null; skor: number | null };
export type Pertandingan = { id: string; d: string; liga: string; lomba: string; tempat: string | null; status: 'nanti' | 'main' | 'usai'; h: Sisi; a: Sisi };
export type Baris = { nama: string; k: string | null; main: number; m: number; s: number; kalah: number; selisih: number; poin: number };
export type DataLaga = { klasemen: Record<string, Baris[]>; laga: Pertandingan[]; utama: Pertandingan[]; timnas: Pertandingan[] };
export const KOSONG: DataLaga = { klasemen: {}, laga: [], utama: [], timnas: [] };

export const kunci = (nama: string, liga: string) => LAIN[nama] ?? kenaliKlub(nama, liga, 'id').find((k) => !(liga in KODE) || KLUB[k].liga === liga) ?? null;

/* eslint-disable @typescript-eslint/no-explicit-any */
async function api(jalur: string): Promise<any> {
  const r = await fetch(API + jalur, { signal: AbortSignal.timeout(15000), cache: 'no-store' });
  if (!r.ok) throw new Error(`ESPN menjawab HTTP ${r.status}`);
  return r.json();
}
const angka = (v: any) => { const n = Number(v?.displayValue ?? v?.value ?? v); return v == null || v === '' || Number.isNaN(n) ? null : n; };

export function bacaLaga(e: any, liga: string, lomba: string): Pertandingan | null {
  const c = e.competitions?.[0], st = (c?.status ?? e.status)?.type;
  const sisi = (di: string): Sisi | null => {
    const x = c?.competitors?.find((y: any) => y.homeAway === di);
    if (!x) return null;
    const logo = x.team.logo ?? x.team.logos?.[0]?.href ?? null;
    return { nama: liga === 'timnas' ? NEGARA[x.team.displayName] ?? x.team.displayName : x.team.displayName, k: liga === 'timnas' ? null : kunci(x.team.displayName, liga), logo: typeof logo === 'string' && logo.startsWith('https://') ? logo : null, skor: st?.state === 'pre' ? null : angka(x.score) };
  };
  const h = sisi('home'), a = sisi('away');
  if (!h || !a || !Date.parse(e.date) || /POSTPONED|CANCEL|ABANDON/.test(st?.name ?? '')) return null;
  return { id: String(e.id), d: new Date(e.date).toISOString(), liga, lomba, tempat: c.venue?.fullName ?? null, status: st?.state === 'post' ? 'usai' : st?.state === 'in' ? 'main' : 'nanti', h, a };
}

function bacaKlasemen(j: any, liga: string): Baris[] {
  const baris = (j.children ?? []).flatMap((c: any) => c.standings?.entries ?? []).map((e: any) => {
    const n = (x: string) => Number(e.stats.find((s: any) => s.name === x)?.value) || 0;
    return { nama: e.team.displayName, k: kunci(e.team.displayName, liga), main: n('gamesPlayed'), m: n('wins'), s: n('ties'), kalah: n('losses'), selisih: n('pointDifferential'), poin: n('points'), r: n('rank') };
  }).sort((a: any, b: any) => a.r - b.r || b.poin - a.poin || b.selisih - a.selisih);
  return baris.map(({ r: _, ...b }: any) => b);
}

const bulan = (dari: number, sampai: number, kini: Date) => Array.from({ length: sampai - dari + 1 }, (_, i) => {
  const d = new Date(Date.UTC(kini.getUTCFullYear(), kini.getUTCMonth() + dari + i, 1));
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
});

/** Permintaan yang gagal tidak menghapus data lama: bagian itu memakai isi sebelumnya. */
export async function ambilLaga(lama: DataLaga, kini = new Date()): Promise<{ isi: DataLaga; gagal: number }> {
  let gagal = 0;
  const coba = async <T,>(p: Promise<T>, ganti: T) => { try { return await p; } catch { gagal++; return ganti; } };
  const daftar = (j: any, liga: string, lomba: string | null) => ((j.events ?? []) as any[]).map((e) => bacaLaga(e, liga, lomba ?? String(e.league?.name ?? '').replace('Spanish LALIGA', 'LaLiga').replace(/^Spanish /, '').replace('UEFA ', ''))).filter((x): x is Pertandingan => !!x);
  const papan = (kode: string, b: string) => api(`site/v2/sports/soccer/${kode}/scoreboard?dates=${b}&limit=300`);
  const tim = 'site/v2/sports/soccer/all/teams/86/schedule', awal = kini.getUTCDate() < 10 ? -1 : 0;

  const [klas, laga, utama, timnas] = await Promise.all([
    Promise.all(Object.entries(KODE).map(async ([l, c]) => [l, await coba(api(`v2/sports/soccer/${c}/standings`).then((j) => bacaKlasemen(j, l)), lama.klasemen[l] ?? [])] as const)),
    Promise.all(Object.entries(KODE).flatMap(([l, c]) => bulan(awal, 1, kini).map((b) => coba(papan(c, b).then((j) => daftar(j, l, null)), lama.laga.filter((x) => x.liga === l && x.d.startsWith(`${b.slice(0, 4)}-${b.slice(4)}`)))))),
    coba(Promise.all([api(tim), api(`${tim}?fixture=true`)]).then((j) => j.flatMap((x) => daftar(x, 'esp', null))), lama.utama),
    Promise.all(Object.entries(LOMBA).flatMap(([c, n]) => bulan(-1, 2, kini).map((b) => coba(papan(c, b).then((j) => daftar(j, 'timnas', n)), lama.timnas.filter((x) => x.lomba === n && x.d.startsWith(`${b.slice(0, 4)}-${b.slice(4)}`)))))),
  ]);
  const rapi = (a: Pertandingan[], hari: number) => [...new Map(a.map((x) => [x.id, x])).values()].filter((x) => Date.parse(x.d) > kini.getTime() - hari * 864e5).sort((x, y) => x.d.localeCompare(y.d));
  return {
    gagal,
    isi: { klasemen: Object.fromEntries(klas.filter(([, b]) => b.length)), laga: rapi(laga.flat(), 21), utama: rapi(utama, 30), timnas: rapi(timnas.flat(), 60).filter((x) => x.h.nama === 'Indonesia' || x.a.nama === 'Indonesia') },
  };
}

export const terakhir = (a: Pertandingan[]) => a.filter((x) => x.status === 'usai').at(-1) ?? null;
export const berikut = (a: Pertandingan[]) => a.filter((x) => x.status !== 'usai' && Date.parse(x.d) > Date.now() - 3 * 36e5);
export const lagaKlub = (d: DataLaga, k: string) => (k === KLUB_UTAMA && d.utama.length ? d.utama : d.laga.filter((x) => x.h.k === k || x.a.k === k));
