import { mediaSaja, tierBerita } from './jurnalis.ts';
import { bacaUmpan, KONTRAK, type Berita } from './baca.ts';
import { namaKlub, polos } from './klub.ts';
import { besarAwal, type PemainLiga } from './pemain.ts';
import { SUMBER, type Sumber } from './sumber.ts';
import { kataNama } from './sebut.ts';

export type BarisStat = { nama: string; klub: string | null; main: number; gol: number; as: number | null; tembak: number | null; tepat: number | null; kk: number; km: number; selamat: number | null };
export type BarisMain = { id: string; d: string | null; lawan: string; tandang: boolean; hasil: 'M' | 'S' | 'K' | null; skor: string; gol: number; as: number | null; tembak: number | null; kk: number; km: number };
export type Detail = { lahir: string | null; tinggi: number | null; berat: number | null; stat: BarisStat[]; laga: BarisMain[]; karier: { nama: string; masa: string; kini: boolean }[] };
const KOSONG: Detail = { lahir: null, tinggi: null, berat: null, stat: [], laga: [], karier: [] };

const ESPN: Record<string, string> = { eng: 'eng.1', esp: 'esp.1', ita: 'ita.1', ger: 'ger.1', fra: 'fra.1' };
const LOMBA: [RegExp, string][] = [[/LALIGA/, 'LaLiga'], [/UEFA Nations League/, 'Nations League'], [/International Friendly/, 'Uji coba negara'], [/FIFA World Cup/, 'Piala Dunia'], [/Club World Cup/, 'Piala Dunia Klub'], [/Club Friendly/, 'Uji coba klub'], [/Champions League/, 'Liga Champions'], [/Europa League/, 'Liga Europa'], [/Conference League/, 'Liga Konferensi'], [/Women.?s/, 'Putri']];
export const lomba = (s: string) => { const [, th, n] = /^(\d{4}(?:-\d{2})?)\s+(.+)$/.exec(s) ?? [, '', s]; const c = LOMBA.find(([p]) => p.test(n!)); return `${c && !/Qualif/.test(n!) ? c[1] : n!.replace(/^(English|Italian|German|French|Spanish) /, '')}${th ? ` ${th.replace('-', '/')}` : ''}`; };

/* eslint-disable @typescript-eslint/no-explicit-any */
const angka = (v: any) => Number(v) || 0;
export function bacaDetailEspn(profil: any, ringkas: any, log: any, bio: any): Detail {
  const a = profil?.athlete ?? {}, kaki = /(\d+)' (\d+)"/.exec(a.displayHeight ?? ''), lbs = /(\d+) lbs/.exec(a.displayWeight ?? ''), lahir = /^(\d+)\/(\d+)\/(\d{4})$/.exec(a.displayDOB ?? '');
  const pasang = (nama: string[], isi: any[]) => Object.fromEntries((nama ?? []).map((n, i) => [n, isi?.[i]]));
  const stat = (ringkas?.statistics?.splits ?? []).map((s: any) => {
    const x: any = pasang(ringkas.statistics.names, s.stats);
    return { nama: lomba(s.displayName), klub: null, main: angka(x.starts), gol: angka(x.totalGoals), as: 'goalAssists' in x ? angka(x.goalAssists) : null, tembak: 'totalShots' in x ? angka(x.totalShots) : null, tepat: 'shotsOnTarget' in x ? angka(x.shotsOnTarget) : null, kk: angka(x.yellowCards), km: angka(x.redCards), selamat: 'saves' in x ? angka(x.saves) : null };
  });
  const baris = new Map<string, any>((log?.seasonTypes ?? []).flatMap((t: any) => t.categories ?? []).flatMap((c: any) => c.events ?? []).map((e: any) => [String(e.eventId), pasang(log.names, e.stats)]));
  const laga = Object.values((log?.events ?? {}) as Record<string, any>).filter((e) => baris.has(String(e.id)) && Date.parse(e.gameDate)).map((e): BarisMain => {
    const x = baris.get(String(e.id)), tandang = e.atVs === '@', kami = tandang ? e.awayTeamScore : e.homeTeamScore, dia = tandang ? e.homeTeamScore : e.awayTeamScore, b = angka(kami) - angka(dia);
    return { id: String(e.id), d: new Date(e.gameDate).toISOString(), lawan: e.opponent?.displayName ?? '-', tandang, hasil: b > 0 ? 'M' : b < 0 ? 'K' : 'S', skor: `${kami}–${dia}`, gol: angka(x.totalGoals), as: 'goalAssists' in x ? angka(x.goalAssists) : null, tembak: 'totalShots' in x ? angka(x.totalShots) : null, kk: angka(x.yellowCards), km: angka(x.redCards) };
  }).sort((p, q) => q.d!.localeCompare(p.d!));
  const karier = (bio?.teamHistory ?? []).map((t: any) => { const masa = String(t.seasons ?? '').replace(/CURRENT/g, 'sekarang').replace(/\b(\d{4})-\1\b/g, '$1'); return { nama: t.displayName, masa, kini: masa.includes('sekarang') }; });
  return { lahir: lahir ? `${lahir[3]}-${lahir[2].padStart(2, '0')}-${lahir[1].padStart(2, '0')}` : null, tinggi: kaki ? Math.round((+kaki[1] * 12 + +kaki[2]) * 2.54) : null, berat: lbs ? Math.round(+lbs[1] * 0.4536) : null, stat, laga, karier };
}

const teks = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const rapi = (s: string) => besarAwal(s).replace(/\b(Bri|Epa|Fc|Psm|Pss|Psim|Psbs|Psis|Psms|Psps|Psgc|U\d\d|Ps)\b/g, (x) => x.toUpperCase());
export function bacaDetailIleague(h: string, klubKini: string): Detail {
  const bagian = (id: string) => (h.split(`id="${id}"`)[1] ?? '').split('class="tab-pane')[0], baris = (s: string) => [...s.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => teks(x[1]))), kartu = (s: string) => (s ?? '').split('/').map(angka);
  const stat = baris(bagian('clubhistory')).slice(1).filter((r) => r.length >= 6 && r[0]).map((r): BarisStat => { const [kk, km = 0] = kartu(r.at(-1)!); return { nama: rapi(r[0]), klub: rapi(r[2]), main: angka(r[3]), gol: angka(r[4]), as: null, tembak: null, tepat: null, selamat: r.length >= 7 ? angka(r[5]) : null, kk, km }; });
  const saya = polos(klubKini).toUpperCase().split(' ')[0];
  const laga = baris(bagian('matchhistory')).slice(1).flatMap((r, i): BarisMain[] => {
    const m = /^(.+?)\s+(\d+)\s*-\s*(\d+)\s+(.+)$/.exec(r[0] ?? '');
    if (!m || r.length < 4) return [];
    const kandang = m[1].toUpperCase().includes(saya), tandang = !kandang && m[4].toUpperCase().includes(saya), b = (kandang ? 1 : -1) * (+m[2] - +m[3]), [kk, km = 0] = kartu(r[3]);
    if (!kandang && !tandang) return [];
    return [{ id: `${i}`, d: null, lawan: rapi(kandang ? m[4] : m[1]), tandang, hasil: b > 0 ? 'M' : b < 0 ? 'K' : 'S', skor: kandang ? `${m[2]}–${m[3]}` : `${m[3]}–${m[2]}`, gol: angka(r[1]), as: null, tembak: null, kk, km }];
  });
  return { ...KOSONG, stat, laga };
}

const ambil = async (u: string) => { const r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Lettura/1.0' } }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
/** Bagian yang gagal dibiarkan kosong. Kalau semuanya gagal, galatnya diteruskan supaya hasil kosong tidak ikut disimpan. */
export async function ambilDetail(p: Pick<PemainLiga, 'id' | 'k' | 'l' | 'tk'>): Promise<Detail> {
  if (p.id.startsWith('i')) {
    const musim = p.l === 'idn' ? 'bri_super_league_2026-27' : 'pegadaian_championship_2026-27';
    return bacaDetailIleague(await (await ambil(`https://ileague.id/clubs/singleplayer/${musim}/${encodeURIComponent(p.id.slice(p.k.length + 2))}${p.tk ? `?token=${encodeURIComponent(p.tk)}` : ''}`)).text(), namaKlub(p.k));
  }
  const u = `https://site.web.api.espn.com/apis/common/v3/sports/soccer/${ESPN[p.l]}/athletes/${Number(p.id.slice(1))}`;
  const r = await Promise.allSettled(['', '/overview', '/gamelog', '/bio'].map(async (x) => (await ambil(u + x)).json())), v = r.map((x) => (x.status === 'fulfilled' ? x.value : null));
  if (v.every((x) => !x)) throw new Error('Detail pemain tidak terbaca.');
  return bacaDetailEspn(v[0], v[1], v[2], v[3]);
}

const BAHASA: Record<string, [Sumber['bahasa'], string]> = { eng: ['en', 'hl=en-GB&gl=GB&ceid=GB:en'], esp: ['es', 'hl=es&gl=ES&ceid=ES:es'], ita: ['it', 'hl=it&gl=IT&ceid=IT:it'], ger: ['de', 'hl=de&gl=DE&ceid=DE:de'], fra: ['fr', 'hl=fr&gl=FR&ceid=FR:fr'], idn: ['id', 'hl=id&gl=ID&ceid=ID:id'] };
/** Nama pendek, nama Indonesia, dan nama yang dipakai dua pemain dicari bersama nama klubnya. */
export function kueri(p: PemainLiga, kembar: boolean): string {
  const w = p.n.split(/\s+/), indo = p.l.startsWith('idn'), bentuk = indo && w.length > 2 ? [p.n, w.slice(0, 2).join(' '), w.slice(1, 3).join(' ')] : [p.n];
  const nama = bentuk.map((x) => `"${x.replace(/"/g, '')}"`).join(' OR ');
  return `${bentuk.length > 1 ? `(${nama})` : nama}${indo || kembar || w.length === 1 ? ` "${namaKlub(p.k)}"` : ''} when:${indo ? 180 : 30}d`;
}
/** Judul yang tidak menyebut namanya dibuang: Google juga mencocokkan isi artikel, yang sering hanya menyinggung sekilas. */
export async function ambilBeritaNama(p: PemainLiga, kembar: boolean, wilayah = p.l.startsWith('idn') ? ['idn'] : [...new Set(['idn', 'eng', p.l])]): Promise<Berita[]> {
  const indo = p.l.startsWith('idn'), q = encodeURIComponent(kueri(p, kembar)), kata = kataNama(p.n).map((x) => x.toLowerCase()).filter((x) => x.length > 3), nama = new Set(indo && kata.length ? kata : [kataNama(p.n).at(-1)?.toLowerCase() ?? '']);
  const r = await Promise.allSettled(wilayah.map(async (l) => {
    const [bahasa, alamat] = BAHASA[l];
    return bacaUmpan(await (await ambil(`https://news.google.com/rss/search?q=${q}&${alamat}`)).text(), { id: 'gn-pemain', nama: 'Google News', url: '', bahasa, tier: 3, liga: p.l, google: true }, Date.now(), indo ? 180 : 31);
  }));
  if (r.every((x) => x.status === 'rejected')) throw new Error('Google News tidak terbaca.');
  return r.flatMap((x) => (x.status === 'fulfilled' ? x.value : [])).filter((b) => kataNama(b.judul).some((k) => nama.has(k.toLowerCase()))).map((b) => ({ ...b, klub: b.klub.includes(p.k) ? b.klub : [...b.klub, p.k], liga: b.liga.includes(p.l) ? b.liga : [...b.liga, p.l], tier: tierBerita(b, SUMBER.find((s) => s.nama === mediaSaja(b.media))?.tier ?? 3) }));
}

const KONTRAK_LAIN = /\b(contrat|contrato|contratto|vertrag\w*|kontrak|contract)\b/i;
const DISIPLIN = /\b(banned|suspen(ded|sion|dido|du)|sanction(ed|s)?|fined|charged|misconduct|arrest\w*|lawsuit|sancion\w*|squalific\w*|multa|gesperrt|sperre|sanksi|skors\w*|denda|dihukum|polisi|ditangkap|kidnap\w*|penculikan)\b/i;
export type Isu = 'transfer' | 'cedera' | 'kontrak' | 'disiplin';
export const ISU: Record<Isu, string> = { transfer: 'Transfer', cedera: 'Cedera dan kebugaran', kontrak: 'Kontrak', disiplin: 'Sanksi dan kasus hukum' };
export function bacaIsu(b: Pick<Berita, 'judul' | 'tahap' | 'cedera'>): Isu | null {
  const t = polos(b.judul);
  return b.tahap > 0 ? 'transfer' : b.cedera ? 'cedera' : DISIPLIN.test(t) ? 'disiplin' : KONTRAK.test(t) || KONTRAK_LAIN.test(t) ? 'kontrak' : null;
}
