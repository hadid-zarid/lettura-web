import { KLUB, LIGA, namaKlub, polos } from './klub.ts';

/** liput: kode klub, kode liga, atau '*' untuk semua liga. */
export type Jurnalis = { nama: string; media: string; tier: 1 | 2 | 3; liput: string[] };
const J = (nama: string, media: string, tier: 1 | 2 | 3, ...liput: string[]): Jurnalis => ({ nama, media, tier, liput });

/** Diringkas dari The Football Transfer Desk dan The False 9, sama seperti di Radar versi pertama. */
export const JURNALIS: Jurnalis[] = [
  J('Fabrizio Romano', '', 2, '*'),
  J('David Ornstein', 'The Athletic', 1, 'eng'),
  J('Dharmesh Sheth', 'Sky Sports', 2, 'eng'),
  J('Kaveh Solhekol', 'Sky Sports', 2, 'eng'),
  J('Sami Mokbel', '', 2, 'arsenal', 'eng'),
  J('Jason Burt', 'The Telegraph', 2, 'eng'),
  J('Ed Aarons', 'The Guardian', 2, 'eng'),
  J('Adam Crafton', 'The Athletic', 2, 'eng'),
  J('Ben Jacobs', '', 3, 'eng'),
  J('Dean Jones', '', 3, 'eng'),
  J('Graeme Bailey', '', 3, 'eng'),
  J('Simon Collings', 'The Sun', 2, 'arsenal'),
  J('Charles Watts', '', 2, 'arsenal'),
  J('James Olley', 'ESPN', 2, 'arsenal', 'chelsea', 'spurs'),
  J('James McNicholas', 'The Athletic', 2, 'arsenal'),
  J('Art de Roché', 'The Athletic', 2, 'arsenal'),
  J('Sam Dean', 'The Telegraph', 2, 'arsenal'),
  J('Matt Law', 'The Telegraph', 1, 'chelsea'),
  J('Simon Johnson', 'The Athletic', 1, 'chelsea'),
  J('Liam Twomey', 'The Athletic', 2, 'chelsea'),
  J('Nizaar Kinsella', 'BBC Sport', 2, 'chelsea'),
  J('Jacob Steinberg', 'The Guardian', 2, 'chelsea'),
  J('Paul Joyce', 'The Times', 1, 'liverpool', 'everton'),
  J('James Pearce', 'The Athletic', 1, 'liverpool'),
  J('Ian Doyle', 'Liverpool Echo', 2, 'liverpool'),
  J('Paul Gorst', 'Liverpool Echo', 2, 'liverpool'),
  J('David Lynch', '', 2, 'liverpool'),
  J('Andy Hunter', 'The Guardian', 2, 'liverpool', 'everton'),
  J('Patrick Boyland', 'The Athletic', 1, 'everton'),
  J('Laurie Whitwell', 'The Athletic', 1, 'man-utd'),
  J('Simon Stone', 'BBC Sport', 1, 'man-utd', 'man-city'),
  J('Rob Dawson', 'ESPN', 2, 'man-utd'),
  J('Mark Ogden', 'ESPN', 2, 'man-utd'),
  J('Samuel Luckhurst', '', 2, 'man-utd'),
  J('Tyrone Marshall', 'Manchester Evening News', 2, 'man-utd'),
  J('Steven Railston', 'Manchester Evening News', 2, 'man-utd'),
  J('Jamie Jackson', 'The Guardian', 2, 'man-utd', 'man-city'),
  J('James Ducker', 'The Telegraph', 2, 'man-utd', 'man-city'),
  J('Sam Lee', 'The Athletic', 1, 'man-city'),
  J('Jack Gaughan', 'Daily Mail', 2, 'man-city'),
  J('Simon Bajkowski', 'Manchester Evening News', 2, 'man-city'),
  J('Alasdair Gold', 'football.london', 2, 'spurs'),
  J('Jack Pitt-Brooke', 'The Athletic', 2, 'spurs'),
  J('Jay Harris', 'The Athletic', 2, 'spurs'),
  J('David Hytner', 'The Guardian', 2, 'spurs', 'arsenal'),
  J('George Caulkin', 'The Athletic', 1, 'newcastle'),
  J('Chris Waugh', 'The Athletic', 1, 'newcastle'),
  J('Craig Hope', 'Daily Mail', 1, 'newcastle'),
  J('Keith Downie', 'Sky Sports', 2, 'newcastle'),
  J('Lee Ryder', 'Chronicle Live', 2, 'newcastle'),
  J('John Percy', 'The Telegraph', 2, 'aston-villa', 'nott-m-forest', 'coventry-city'),
  J('Jacob Tanswell', 'The Athletic', 2, 'aston-villa'),
  J('Andy Naylor', 'The Athletic', 2, 'brighton'),
  J('Beren Cross', 'The Athletic', 2, 'leeds'),
  J('Matt Woosnam', 'The Athletic', 2, 'crystal-palace'),
  J('Michael Walker', 'The Athletic', 2, 'sunderland', 'newcastle'),
  J('Mario Cortegana', 'The Athletic', 1, 'real-madrid'),
  J('José Félix Díaz', 'Marca', 2, 'real-madrid'),
  J('Arancha Rodríguez', '', 2, 'real-madrid'),
  J('José Luis Sánchez', 'El Chiringuito', 2, 'real-madrid'),
  J('Fernando Polo', 'Mundo Deportivo', 1, 'barcelona'),
  J('Gerard Romero', 'Jijantes', 2, 'barcelona'),
  J('Marcelo Bechler', 'TNT Sports Brasil', 2, 'barcelona'),
  J('Pol Ballús', 'The Athletic', 2, 'barcelona'),
  J('Samuel Marsden', 'ESPN', 2, 'barcelona'),
  J('Dermot Corrigan', 'The Athletic', 2, 'esp'),
  J('Matteo Moretto', '', 2, 'esp', 'ita'),
  J('Gianluca Di Marzio', 'Sky Sport Italia', 1, 'ita'),
  J('Romeo Agresti', 'Goal', 1, 'juventus'),
  J('Alfredo Pedullà', '', 2, 'ita'),
  J('Nicolò Schira', '', 3, 'ita'),
  J('Florian Plettenberg', 'Sky Sport Deutschland', 2, 'ger'),
  J('Christian Falk', 'Bild', 2, 'bayern-munich'),
  J('Seb Stafford-Bloor', 'The Athletic', 2, 'ger'),
  J('Manuel Veth', 'Transfermarkt', 2, 'ger'),
  J('Raphael Honigstein', 'The Athletic', 3, 'ger'),
  J('Fabrice Hawkins', 'RMC Sport', 2, 'fra'),
  J('Santi Aouna', 'Foot Mercato', 2, 'fra'),
  J('Loïc Tanzi', 'L’Équipe', 2, 'fra'),
  J('Benjamin Quarez', 'Le Parisien', 2, 'paris-saint-germain'),
  J('Rudy Galetti', '', 3, '*'),
  J('Ekrem Konur', '', 3, '*'),
  J('Sacha Tavolieri', '', 3, '*'),
  J('Duncan Castles', '', 3, '*'),
];

const rapi = (s: string) => ` ${polos(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
/** Nama belakang yang cukup khas untuk dikenali sendirian di judul. */
const KHAS = new Set(['ornstein', 'plettenberg', 'di marzio', 'moretto', 'schira', 'pedulla', 'galetti', 'aouna', 'tavolieri', 'cortegana', 'agresti']);
const POLA = JURNALIS.map((j) => { const n = rapi(j.nama).trim(), b = n.split(' ').slice(1).join(' '); return { j, nama: ` ${n} `, belakang: KHAS.has(b) ? ` ${b} ` : null }; });

export const jurnalisDiJudul = (judul: string): Jurnalis[] => { const t = rapi(judul); return POLA.filter((p) => t.includes(p.nama) || (p.belakang && t.includes(p.belakang))).map((p) => p.j); };
export const jurnalisPenulis = (penulis: string): Jurnalis | undefined => { const t = rapi(penulis); return POLA.find((p) => t.includes(p.nama))?.j; };

/** Penulis disimpan di depan nama medianya: "Ian Doyle, Liverpool Echo". */
export const penulisDari = (media: string) => { const i = media.indexOf(', '); return i > 0 ? JURNALIS.find((j) => j.nama === media.slice(0, i)) : undefined; };
/** Nama medianya saja, supaya dua penulis dari satu media tidak dihitung dua media. */
export const mediaSaja = (media: string) => { const j = penulisDari(media), m = j ? media.slice(j.nama.length + 2) : media; return j && m === 'Bluesky' ? j.media || j.nama : m; };
export const jurnalisBerita = (b: { judul: string; media: string }): Jurnalis[] => { const p = penulisDari(b.media); return [...new Set([...(p ? [p] : []), ...jurnalisDiJudul(b.judul)])]; };

/** Tier berlaku untuk klub liputannya. Di luar itu turun satu tingkat. */
export function tierUntuk(j: Jurnalis, klub: string[]): number {
  const kena = j.liput.includes('*') || !klub.length || klub.some((k) => j.liput.includes(k) || j.liput.includes(KLUB[k]?.liga));
  return kena ? j.tier : Math.min(3, j.tier + 1);
}
export function tierBerita(b: { judul: string; media: string; klub: string[] }, tierMedia: number): number {
  const penulis = penulisDari(b.media), kutip = jurnalisDiJudul(b.judul);
  let t = penulis ? Math.min(tierMedia, tierUntuk(penulis, b.klub)) : tierMedia;
  for (const j of kutip) {
    const asal = j.nama === 'Fabrizio Romano' && /\bhere we go\b/i.test(b.judul) ? 1 : tierUntuk(j, b.klub);
    // Media yang hanya mengutip naik paling banyak satu tingkat.
    t = Math.min(t, Math.max(asal, tierMedia - 1));
  }
  return t;
}

export const liputan = (j: Jurnalis) => j.liput.filter((c) => c !== '*').map((c) => (LIGA[c] ? `seluruh ${LIGA[c]}` : namaKlub(c))).join(', ');
/** Dikelompokkan per liga, tier terbaik dulu, lalu yang beritanya paling banyak. */
export function kelompokJurnalis(jumlah: Map<Jurnalis, number>): [string, Jurnalis[]][] {
  return ['*', 'eng', 'esp', 'ita', 'ger', 'fra'].map((l) => [l === '*' ? 'Semua liga' : LIGA[l], JURNALIS.filter((j) => j.liput.some((c) => c === l || KLUB[c]?.liga === l))
    .sort((a, b) => a.tier - b.tier || (jumlah.get(b) ?? 0) - (jumlah.get(a) ?? 0))] as [string, Jurnalis[]]);
}
