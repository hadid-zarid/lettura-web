import { KLUB, polos } from './klub.ts';
import type { PemainLiga } from './pemain.ts';

/** Mencari pemain yang disebut di judul berita. Lebih baik melewatkan berita daripada memasangnya ke orang yang salah. */
export type Indeks = { pasangan: Map<string, PemainLiga[]>; tunggal: Map<string, PemainLiga[]>; kata: Map<string, number> };
const SAMBUNG = new Set('de da do dos das di del della la le van von der den ter ten el al bin ibn junior jr dan and of the a m muh muhammad muhamad mohammad mohamed moch ahmad achmad'.split(' '));
const NAMA_KLUB = new Set(Object.values(KLUB).flatMap((v) => polos(v.nama).toLowerCase().split(/[^a-z0-9]+/)));
/** "Richarlison's" dan "d'Endrick" tetap terbaca sebagai namanya. */
export const kataNama = (s: string) => polos(s).replace(/'s\b/g, '').replace(/\b[dl]'(?=[A-Z])/g, '').replace(/'/g, '').split(/[^A-Za-z]+/).filter(Boolean);
const kecil = (s: string) => kataNama(s).map((x) => x.toLowerCase());
const tambah = (m: Map<string, PemainLiga[]>, k: string, p: PemainLiga) => { const a = m.get(k); if (!a) m.set(k, [p]); else if (!a.includes(p)) a.push(p); };

export function buatIndeks(semua: PemainLiga[]): Indeks {
  const x: Indeks = { pasangan: new Map(), tunggal: new Map(), kata: new Map() };
  for (const p of semua) {
    const w = kecil(p.n), indo = p.l.startsWith('idn');
    for (const k of new Set(w)) x.kata.set(k, (x.kata.get(k) ?? 0) + 1);
    // Nama resmi pemain Indonesia sering lebih panjang dari yang ditulis media: Thom Jan Marinus Haye menjadi Thom Haye.
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j < (indo ? w.length : Math.min(w.length, i + 2)); j++) if (![w[i], w[j]].some((k) => SAMBUNG.has(k) || k.length < 3)) tambah(x.pasangan, `${w[i]} ${w[j]}`, p);
    // Media Eropa memakai nama belakang; media Indonesia bisa memakai kata mana saja dari nama lengkap.
    for (const k of indo ? w : w.slice(-1)) if (k.length >= 4 && !SAMBUNG.has(k) && !NAMA_KLUB.has(k)) tambah(x.tunggal, k, p);
  }
  return x;
}

export function sebutan(judul: string, klub: string[], x: Indeks): PemainLiga[] {
  const w = kataNama(judul), besar = w.map((k) => /^[A-Z]/.test(k)), kc = w.map((k) => k.toLowerCase()), hasil = new Set<PemainLiga>(), pakai = new Set<number>();
  const satu = (a: PemainLiga[] | undefined, wajibKlub: boolean) => { const b = (a ?? []).filter((p) => klub.includes(p.k)); return b.length === 1 ? b[0] : !wajibKlub && a?.length === 1 ? a[0] : null; };
  for (let i = 0; i + 1 < w.length; i++) {
    if (!besar[i] || !besar[i + 1]) continue;
    const a = x.pasangan.get(`${kc[i]} ${kc[i + 1]}`), p = satu(a, false);
    if (a) { pakai.add(i); pakai.add(i + 1); }
    if (p) hasil.add(p);
  }
  for (let i = 0; i < w.length; i++) {
    if (!besar[i] || pakai.has(i)) continue;
    const a = x.tunggal.get(kc[i]);
    if (!a) continue;
    // Nama panggung satu kata seperti "Raphinha" cukup unik tanpa nama klub di judul, selama tidak dipakai pemain lain.
    const khas = a.length === 1 && !a[0].l.startsWith('idn') && kecil(a[0].n).length === 1 && kc[i].length >= 6 && x.kata.get(kc[i]) === 1;
    const p = satu(a, !khas);
    // Nama depan Indonesia yang umum, seperti Andre, bisa saja milik pengurus klub.
    if (p && p.l.startsWith('idn') && x.kata.get(kc[i])! > 1 && kecil(p.n).length > 1) continue;
    if (p) hasil.add(p);
  }
  return [...hasil];
}

const AKSEN: Record<string, string> = { a: 'aàáâãäåāăą', c: 'cçćč', d: 'dđď', e: 'eèéêëēėęě', g: 'gğģ', i: 'iìíîïīıİ', l: 'lłľ', n: 'nñńňņ', o: 'oòóôõöøōő', r: 'rřŕ', s: 'sśšşș', t: 'tťţț', u: 'uùúûüūůű', y: 'yýÿ', z: 'zźżž' };
/** Pola pencarian di basis data. ESPN menulis Modric, media menulis Modrić: keduanya harus ketemu. */
export function kataCari(p: PemainLiga): string[] {
  const w = p.n.split(/[\s-]+/).map((k) => polos(k).toLowerCase().replace(/[^a-z']/g, '')).filter((k) => k.length >= 4 && !SAMBUNG.has(k)), a = p.l.startsWith('idn') ? w : w.slice(-1);
  return [...new Set(a.length ? a : [polos(p.n).toLowerCase().replace(/[^a-z']+/g, ' ').trim()])].filter(Boolean).map((k) => k.replace(/[a-z]/g, (h) => (AKSEN[h] ? `[${AKSEN[h]}]` : h)).replace(/ /g, '[ -]+'));
}
