import { halamanLama, KONTRAK, type Berita } from './baca.ts';
import { mediaSaja } from './jurnalis.ts';
import { kenaliKlub, namaKlub, polos } from './klub.ts';
import type { PemainLiga } from './pemain.ts';
import { kataNama, sebutan, type Indeks } from './sebut.ts';

export type Rumor = { p: PemainLiga; suhu: number; tahap: number; media: number; ke: string[]; keLain: string | null; datang: boolean; bantah: number; hwg: boolean; kontrak: boolean; awal: string; sinyal: Berita[] };
/** Lima kelompok suhu, sama seperti di Radar versi pertama. */
export const SUHU: [number, string, string][] = [
  [0, 'Gosip', 'Namanya baru disebut satu atau dua media, sering kali media gosip. Belum ada tanda klub bergerak. Cukup dibaca, jangan dipercaya dulu.'],
  [20, 'Ada minat', 'Media yang lebih kuat menulis bahwa klub tertarik atau memantau. Belum ada pembicaraan resmi, dan sebagian besar rumor berhenti di sini.'],
  [40, 'Mulai serius', 'Pembicaraan sudah dilaporkan, atau minatnya diberitakan banyak media sekaligus. Bisa jadi, bisa juga buntu di harga.'],
  [60, 'Hampir jadi', 'Tawaran sudah masuk atau kesepakatan mulai diberitakan. Yang tersisa biasanya harga, gaji, atau izin klub.'],
  [80, 'Tinggal resmi', 'Sudah sepakat menurut banyak media, “here we go” dari Fabrizio Romano, tes medis, atau sudah diumumkan. Hanya batal kalau ada kejadian luar biasa.'],
];
export const kelasSuhu = (s: number) => Math.min(4, Math.floor(s / 20));

const HWG = /(?<!\bno(?: habra|t)? .?)\bhere we go\b/i;
const BANTAH = /\b(den(y|ies|ied)|refut\w*|rejects? (move|talks|approach)|rul(es?|ed) out (a |any |january |summer )*(move|exit|sale|transfer|bid|leaving|departure)|not for sale|no (intention|plans?) (of|to)|stay(s|ing)? (put|at)|wants? to stay|will not (leave|sell|be sold)|won.?t (leave|sell|be sold)|collaps\w*|turn(s|ed)? down|desmiente|niega|no se va|smentisc\w*|smentit\w*|resta(re)? (a|al|alla)|dement\w*|dementiert|bleibt|bantah|membantah|batal|bertahan|tolak|menolak)\b/i;
/** Judul tentang calon pengganti menyebut pemain lama, padahal rumornya milik orang lain. */
const PENGGANTI = /\b(alternativ\w*|replacements?|replac(e|ing)|heir|successor|sostitut\w*|sustitut\w*|relevo|rempla\w*|nachfolg\w*|ersatz|pengganti|recall|richiam\w*)\b/i;
/** Klub tujuan di luar tujuh liga dibaca dari kalimat seperti "to join Trabzonspor". */
const GABUNG = /\b(?:to join|joins?|joining|signs for|moves? to|gabung|bergabung dengan|hijrah ke|pindah ke)\s+([A-Z][\w-]{3,}(?:\s[A-Z][\w-]{3,})?)/;
const BUKAN = /^(January|February|Summer|Another|Rivals?|From|Their|This|With|Premier|Serie|Liga|Club|Klub|Super|Timnas|European|Saudi|Turkish|Real|Manchester|Resmi)\b/;
function tujuanLain(b: Berita[], p: PemainLiga): string | null {
  const n = new Map<string, number>(), diri = new Set([...kataNama(p.n), ...kataNama(namaKlub(p.k))].map((x) => x.toLowerCase()));
  for (const x of b) { const m = GABUNG.exec(polos(x.judul))?.[1]; if (m && !BUKAN.test(m) && !kataNama(m).some((k) => diri.has(k.toLowerCase())) && !kenaliKlub(m, p.l, 'id').length) { const k = m.split(' ')[0]; n.set(k, (n.get(k) ?? 0) + 1); } }
  return [...n].sort((a, c) => c[1] - a[1])[0]?.[0] ?? null;
}
/** "Kvaratskhelia joins PSG" untuk pemain yang sudah di PSG adalah berita kedatangan lama, bukan rumor. */
function sudahDatang(b: Berita, p: PemainLiga): boolean {
  const t = /\b(?:joins?|signs for|signed for|gabung|bergabung dengan|berseragam|rekrut\w*|datangkan)\s+(.{3,40})/i.exec(polos(b.judul))?.[1];
  return b.tahap === 7 && !!t && kenaliKlub(t.split(/\b(?:from|dari|to|for)\b/)[0], p.l, 'id').includes(p.k);
}
export const membantah = (judul: string) => BANTAH.test(polos(judul));

/** 60% dari tahap transfer, 40% dari jumlah media, tier medianya, dan kebaruannya. Bantahan menurunkannya. */
export function hitungSuhu(tahap: number, media: number, tier: number, jam: number, bantah: number): number {
  const ramai = 0.5 * Math.min(1, media / 8) + 0.25 * [0, 1, 0.65, 0.3][tier] + 0.25 * Math.max(0, 1 - jam / 168);
  return Math.round((60 * (tahap / 7) + 40 * ramai) * (1 - bantah / 200));
}

/** Kabar terkuat di atas, sisanya dari yang paling baru. */
function urutSinyal(kabar: Berita[], tahap: number): Berita[] {
  const utama = kabar.filter((b) => b.tahap === tahap).sort((a, b) => a.tier - b.tier || b.terbit.localeCompare(a.terbit))[0];
  return utama ? [utama, ...kabar.filter((b) => b !== utama)] : kabar;
}

export function nilaiRumor(p: PemainLiga, berita: Berita[], kini = Date.now()): Rumor | null {
  const unik = [...new Map(berita.slice().sort((a, b) => b.tier - a.tier || b.media.localeCompare(a.media) || b.tautan.localeCompare(a.tautan)).map((b) => [b.judul, b])).values()].filter((b) => !PENGGANTI.test(polos(b.judul)) && !halamanLama(b)).sort((a, b) => b.terbit.localeCompare(a.terbit));
  const kabar = unik.filter((b) => b.tahap > 0 && !sudahDatang(b, p)), kontrak = unik.filter((b) => KONTRAK.test(polos(b.judul)));
  if (!kabar.length) return null;
  // Tahap tinggi baru dipercaya kalau datang dari tier 1–2 atau dari dua media berbeda.
  const kuat = (t: number) => { const a = kabar.filter((b) => b.tahap >= t); return a.some((b) => b.tier <= 2) || new Set(a.map((b) => mediaSaja(b.media))).size >= 2; };
  let tahap = Math.max(...kabar.map((b) => b.tahap));
  while (tahap > 3 && !kuat(tahap)) tahap--;
  const media = new Set(kabar.map((b) => mediaSaja(b.media))).size, tolak = unik.filter((b) => membantah(b.judul)), bantah = Math.round((100 * (tolak.length + kontrak.length)) / new Set([...kabar, ...tolak, ...kontrak]).size);
  // Tujuan dibaca dari kabar yang paling maju: klub yang dulu cuma berminat tidak mengalahkan klub yang sudah sepakat.
  const maju = tahap >= 5 ? kabar.filter((b) => b.tahap >= tahap - 1) : kabar, hitung = new Map<string, number>(), luar = tahap >= 5 ? tujuanLain(maju, p) : null;
  for (const b of maju) for (const k of b.klub) if (k !== p.k) hitung.set(k, (hitung.get(k) ?? 0) + 1);
  const ke = luar ? [] : [...hitung].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k), tier = Math.min(...kabar.map((b) => b.tier)), jam = (kini - Date.parse(kabar[0].terbit)) / 36e5;
  const keLain = luar ?? (ke.length ? null : tujuanLain(kabar, p));
  // "Here we go" berarti semua pihak sudah setuju, jadi suhunya setara tes medis walau tahap yang tertulis masih sepakat.
  const hwg = kabar.some((b) => b.tahap >= 5 && HWG.test(polos(b.judul)));
  return { p, keLain, suhu: hitungSuhu(hwg ? Math.max(tahap, 6) : tahap, media, tier, jam, bantah), tahap, media, ke, datang: tahap === 7 && !ke.length && !keLain, bantah, hwg, kontrak: kontrak.length > 0, awal: kabar.at(-1)!.terbit, sinyal: urutSinyal(kabar, tahap) };
}

/** Satu rumor per pemain. `lain` berisi berita transfer yang pemainnya tidak ada di tujuh liga. */
export function susunRadar(berita: Berita[], x: Indeks, kini = Date.now()): { rumor: Rumor[]; lain: Berita[] } {
  const per = new Map<PemainLiga, Berita[]>(), lain: Berita[] = [];
  for (const b of berita) {
    const a = sebutan(b.judul, b.klub, x);
    if (!a.length && b.tahap > 0) lain.push(b);
    // Tiga nama atau lebih biasanya rangkuman, bukan rumor satu pemain.
    if (a.length <= 2) for (const p of a) per.set(p, [...(per.get(p) ?? []), b]);
  }
  return { lain, rumor: [...per].map(([p, b]) => nilaiRumor(p, b, kini)).filter((r): r is Rumor => !!r).sort((a, b) => b.suhu - a.suhu || b.media - a.media) };
}
