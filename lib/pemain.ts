import { polos } from './klub.ts';
import { kunci } from './laga.ts';

/** Skuad lima liga top dari API publik ESPN, skuad Indonesia dari situs resmi I.League. */
export type Pos = 'G' | 'D' | 'M' | 'F';
/** Nilai null berarti sumbernya tidak menyebutkan, bukan nol. */
export type PemainLiga = { id: string; n: string; k: string; l: string; pos: Pos | null; no: string; umur: number | null; neg: string; foto: string | null; main: number; gol: number | null; as: number | null; kk: number | null; km: number | null; /** Kode I.League di tautan pemain. Tanpa ini, nama berhuruf khusus tidak bisa dibuka. */ tk?: string };
export type FotoFpl = { n: string; k: string; foto: string };

export const POSISI: Record<Pos, string> = { G: 'Kiper', D: 'Bek', M: 'Gelandang', F: 'Penyerang' };
export const URUT: Record<string, string> = { gol: 'Gol terbanyak', assist: 'Assist terbanyak', main: 'Paling sering main', muda: 'Paling muda', nama: 'Nama A–Z' };

const ESPN: Record<string, string> = { eng: 'eng.1', esp: 'esp.1', ita: 'ita.1', ger: 'ger.1', fra: 'fra.1' };
const API = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
const MUSIM: Record<string, string> = { idn: 'BRI_SUPER_LEAGUE_2026-27', idn2: 'PEGADAIAN_CHAMPIONSHIP_2026-27' };
const ILEAGUE: Record<string, Record<string, string>> = {
  idn: { AREMA_FC: 'arema', BALI_UNITED_FC: 'bali-united', BHAYANGKARA_LAMPUNG_FC: 'bhayangkara-lampung', BORNEO_FC_SAMARINDA: 'borneo-samarinda', DEWA_UNITED_BANTEN_FC: 'dewa-united-banten', GARUDAYAKSA_FC: 'garudayaksa', ISENMULANG_KALTENG_FC: 'isenmulang-kalteng', JAVA_UNITED_FC: 'java-united', MADURA_UNITED_FC: 'madura-united', PERSEBAYA_SURABAYA: 'persebaya', PERSIB_BANDUNG: 'persib', PERSIJA_JAKARTA: 'persija', PERSIJAP_JEPARA: 'persijap', PERSIK_KEDIRI: 'persik', PERSITA: 'persita', PSIM_YOGYAKARTA: 'psim', PSM_MAKASSAR: 'psm', PSS_SLEMAN_: 'pss' },
  idn2: { ADHYAKSA_FC_BEKASI: 'adhyaksa-bekasi', DE_RED_FC: 'de-red', DELTRAS_FC: 'deltras', KENDAL_TORNADO_FC: 'kendal-tornado', PERSELA_LAMONGAN_: 'persela', PERSIBA_BALIKPAPAN: 'persiba', PERSIKAD: 'persikad', PERSIKU_KUDUS: 'persiku', PERSIPURA_JAYAPURA: 'persipura', PERSIRAJA_BANDA_ACEH: 'persiraja', PERSIS_SOLO: 'persis', PS_BARITO_PUTERA: 'barito-putera', PSBS_BIAK: 'psbs', PSGC_CIAMIS: 'psgc', PSIS_SEMARANG: 'psis', PSMS_MEDAN: 'psms', PSPS_PEKANBARU: 'psps', RANS_NUSANTARA_FC: 'rans-nusantara', SEMEN_PADANG_FC: 'semen-padang', SUMSEL_UNITED: 'sumsel-united' },
};

/* Nama negara diterjemahkan lewat daftar bawaan mesin JavaScript, ditambah yang penulisannya berbeda. */
const LAIN: Record<string, string> = { england: 'Inggris', scotland: 'Skotlandia', wales: 'Wales', 'northern ireland': 'Irlandia Utara', 'republic of ireland': 'Irlandia', turkey: 'Turki', turkiye: 'Turki', 'ivory coast': 'Pantai Gading', "cote d'ivoire": 'Pantai Gading', 'congo dr': 'RD Kongo', 'dr congo': 'RD Kongo', 'democratic republic of the congo': 'RD Kongo', congo: 'Kongo', 'cape verde islands': 'Tanjung Verde', 'bosnia-herzegovina': 'Bosnia-Herzegovina', 'bosnia and herzegovina': 'Bosnia-Herzegovina', usa: 'Amerika Serikat', 'korea republic': 'Korea Selatan', 'south korea': 'Korea Selatan', korea: 'Korea Selatan', 'czech republic': 'Ceko', 'the gambia': 'Gambia', macedonia: 'Makedonia Utara', 'fyr macedonia': 'Makedonia Utara', 'north macedonia': 'Makedonia Utara', 'cote d`ivoire': 'Pantai Gading', ivoirienne: 'Pantai Gading', czechia: 'Ceko', 'kyrgyz republic': 'Kirgizstan', kyrgyzstan: 'Kirgizstan', 'republik guinea bissau': 'Guinea-Bissau', 'curacao': 'Curaçao', palestine: 'Palestina', 'timor leste': 'Timor Leste', holland: 'Belanda' };
const NEGARA = (() => {
  const en = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' }), id = new Intl.DisplayNames(['id'], { type: 'region' }), m = new Map<string, string>(), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const a of A) for (const b of A) { const n = en.of(a + b); if (n) m.set(polos(n).toLowerCase(), id.of(a + b)!); }
  return m;
})();
export const besarAwal = (s: string) => s.toLowerCase().replace(/(^|[\s'’.-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
export function negara(s: string | undefined) {
  const t = (s ?? '').trim(), u = polos(t).toLowerCase();
  return LAIN[u] ?? NEGARA.get(u) ?? NEGARA.get(u.replace(' and ', ' & ')) ?? (t === t.toUpperCase() ? besarAwal(t) : t);
}

const minta = async (u: string, ms: number) => {
  const r = await fetch(u, { signal: AbortSignal.timeout(ms), cache: 'no-store', headers: { 'User-Agent': 'Lettura/1.0' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export function bacaSkuadEspn(j: any, k: string, l: string): PemainLiga[] {
  return (j.athletes ?? []).map((a: any) => {
    const s = Object.fromEntries((a.statistics?.splits?.categories ?? []).flatMap((c: any) => c.stats ?? []).map((x: any) => [x.name, Number(x.value) || 0])), p = a.position?.abbreviation;
    return { id: `e${a.id}`, n: a.displayName, k, l, pos: 'GDMF'.includes(p) && p ? p : null, no: String(a.jersey ?? ''), umur: a.age ?? null, neg: negara(a.citizenship), foto: a.headshot ? `https://a.espncdn.com/combiner/i?img=/i/headshots/soccer/players/full/${Number(a.id)}.png&w=220&h=160` : null, main: s.appearances ?? 0, gol: s.totalGoals ?? 0, as: s.goalAssists ?? 0, kk: s.yellowCards ?? 0, km: s.redCards ?? 0 };
  });
}

const teks = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const slug = (u: string) => { try { return decodeURIComponent(u).toLowerCase(); } catch { return u.toLowerCase(); } };
/** Halaman klub memuat pemain dan ofisial dengan bentuk yang sama. Hanya pemain yang punya tautan "singleplayer". */
export function bacaSkuadIleague(h: string, k: string, l: string, gol: Map<string, number>, assist: Map<string, number>): PemainLiga[] {
  const hasil = new Map<string, PemainLiga>();
  for (const x of h.split('<!-- Item Player -->').slice(1)) {
    const u = /clubs\/singleplayer\/[^/"]+\/([^"?]+)/.exec(x)?.[1], tk = /[?&]token=([\w=-]+)/.exec(x)?.[1];
    if (!u) continue;
    const s = slug(u), isi = (nama: string) => teks(new RegExp(`${nama}\\s*</td>\\s*<td[^>]*>([\\s\\S]*?)</td>`).exec(x)?.[1] ?? ''), umur = Number(isi('Usia')), foto = /https:\/\/assets\.ileague\.id\/uploads\/images\/player\/[^"\s]+\.(?:jpe?g|png|webp)/i.exec(x)?.[0];
    hasil.set(s, { id: `i${k}-${s}`, n: besarAwal(s.replace(/_+/g, ' ').trim()), k, l, pos: null, no: teks(/class="number-player"[^>]*>([\s\S]*?)<\/span>/.exec(x)?.[1] ?? ''), umur: umur > 13 && umur < 60 ? umur : null, neg: negara(isi('Negara')), foto: foto ?? null, main: Number(isi('Penampilan')) || 0, gol: gol.get(s) ?? null, as: assist.get(s) ?? null, kk: null, km: null, ...(tk && { tk }) });
  }
  return [...hasil.values()];
}
/** Beranda I.League hanya memuat sepuluh teratas Super League untuk gol ('goals') dan assist ('assists'). */
export function bacaTopSkor(h: string, bagian: 'goals' | 'assists'): Map<string, number> {
  const isi = h.split(`id="${bagian}"`)[1]?.split('class="player-ranking')[0] ?? '';
  return new Map([...isi.matchAll(/clubs\/singleplayer\/[^/"]+\/([^"?]+)"[\s\S]*?class="points">\s*(\d+)/g)].map((m) => [slug(m[1]), Number(m[2])]));
}

/** Foto FPL dipasang bila tepat satu pemain di klub itu yang namanya cocok. */
export function pasangFoto(a: PemainLiga[], foto: FotoFpl[]): PemainLiga[] {
  const kata = (s: string) => polos(s).toLowerCase().split(/[^a-z]+/).filter((x) => x.length > 1);
  const cocok = new Map<string, string>();
  for (const f of foto) {
    const w = kata(f.n), c = w.length ? a.filter((p) => p.k === f.k && w.every((x) => kata(p.n).includes(x))) : [];
    if (c.length === 1) cocok.set(c[0].id, f.foto);
  }
  return a.map((p) => (cocok.has(p.id) ? { ...p, foto: cocok.get(p.id)! } : p));
}

/** Klub yang gagal dibaca memakai data lama. Setelah `batas` milidetik, klub yang tersisa dilewati supaya tugas tidak terputus. */
export async function ambilPemain(lama: Record<string, PemainLiga[]>, foto: FotoFpl[], batas = 42000): Promise<{ isi: Record<string, PemainLiga[]>; gagal: string[] }> {
  const mulai = Date.now(), gagal: string[] = [], isi: Record<string, PemainLiga[]> = {};
  const sisa = () => Math.max(1, Math.min(15000, mulai + batas - Date.now()));
  async function antre<T>(a: T[], n: number, f: (x: T) => Promise<void>) { const q = a.slice(); await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()!); })); }
  const eropa = Object.entries(ESPN).map(async ([l, c]) => {
    let tim: { id: string; k: string }[] = [];
    try { tim = (await (await minta(`${API}${c}/teams?limit=50`, sisa())).json()).sports[0].leagues[0].teams.map((x: any) => ({ id: x.team.id, k: kunci(x.team.displayName, l), n: x.team.displayName })).filter((x: any) => x.k || (gagal.push(x.n), false)); } catch { gagal.push(l); isi[l] = lama[l] ?? []; return; }
    const m = new Map<string, PemainLiga>();
    await antre(tim, 5, async (t) => {
      let p: PemainLiga[];
      try { p = bacaSkuadEspn(await (await minta(`${API}${c}/teams/${t.id}/roster`, sisa())).json(), t.k, l); if (!p.length) throw new Error('kosong'); } catch { gagal.push(t.k); p = (lama[l] ?? []).filter((x) => x.k === t.k); }
      for (const x of p) if (!m.has(x.id) || m.get(x.id)!.main < x.main) m.set(x.id, x);
    });
    isi[l] = l === 'eng' ? pasangFoto([...m.values()], foto) : [...m.values()];
  });
  const indonesia = (async () => {
    let gol = new Map<string, number>(), assist = new Map<string, number>();
    try { const h = await (await minta('https://ileague.id/', sisa())).text(); gol = bacaTopSkor(h, 'goals'); assist = bacaTopSkor(h, 'assists'); } catch { gagal.push('top skor I.League'); }
    isi.idn = []; isi.idn2 = [];
    await antre(Object.entries(ILEAGUE).flatMap(([l, d]) => Object.entries(d).map(([c, k]) => ({ l, c, k }))), 5, async ({ l, c, k }) => {
      let p: PemainLiga[];
      try { p = bacaSkuadIleague(await (await minta(`https://ileague.id/clubs/single/${MUSIM[l]}/${c}`, sisa())).text(), k, l, l === 'idn' ? gol : new Map(), l === 'idn' ? assist : new Map()); if (!p.length) throw new Error('kosong'); } catch { gagal.push(k); p = (lama[l] ?? []).filter((x) => x.k === k); }
      isi[l].push(...p);
    });
  })();
  await Promise.all([...eropa, indonesia]);
  return { isi, gagal };
}

export type SaringPemain = { klub?: string; pos?: string; q?: string; urut?: string };
export function saringPemain(a: PemainLiga[], f: SaringPemain): PemainLiga[] {
  const q = polos(f.q ?? '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  const nama = (x: PemainLiga, y: PemainLiga) => x.n.localeCompare(y.n, 'id'), gol = (x: PemainLiga, y: PemainLiga) => (y.gol ?? -1) - (x.gol ?? -1) || (y.as ?? -1) - (x.as ?? -1) || y.main - x.main || nama(x, y);
  const cara: Record<string, (x: PemainLiga, y: PemainLiga) => number> = { gol, assist: (x, y) => (y.as ?? -1) - (x.as ?? -1) || gol(x, y), main: (x, y) => y.main - x.main || gol(x, y), muda: (x, y) => (x.umur ?? 99) - (y.umur ?? 99) || gol(x, y), nama };
  return a.filter((p) => (!f.klub || p.k === f.klub) && (!f.pos || p.pos === f.pos) && q.every((w) => polos(p.n).toLowerCase().includes(w))).sort(cara[f.urut ?? 'gol'] ?? gol);
}
