import data from './klub.json' with { type: 'json' };

export type Klub = { nama: string; liga: string; w1: string; w2: string; fpl?: string; stadion?: string; foto?: string; kapasitas?: number; berdiri?: number; julukan?: string };
export const KLUB = data as Record<string, Klub>;
export const KLUB_UTAMA = 'real-madrid';

export const LIGA: Record<string, string> = {
  eng: 'Premier League', esp: 'LaLiga', ita: 'Serie A', ger: 'Bundesliga', fra: 'Ligue 1',
  idn: 'BRI Super League', idn2: 'Liga 2',
};

export const polos = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/[’‘]/g, "'");

/** Pola tambahan selain nama klub. Pencocokan peka huruf besar supaya "nice" atau "como" biasa tidak terbaca sebagai klub. */
const LAIN: Record<string, string> = {
  'man-city': 'Manchester City', 'man-utd': 'Manchester United|Man United|MU', spurs: 'Tottenham(?: Hotspur)?',
  'nott-m-forest': 'Nottingham Forest|Nottm Forest', newcastle: 'Newcastle United', leeds: 'Leeds United',
  'coventry-city': 'Coventry', 'hull-city': 'Hull', 'ipswich-town': 'Ipswich', wolves: 'Wolverhampton',
  barcelona: 'Barca|FC Barcelona|Blaugrana', 'real-madrid': 'Los Blancos|Madridista|(?<!Atletico de |Atletico |Atl\\. )Madrid(?! CFF| Open)',
  'atletico-madrid': 'Atletico de Madrid|Atleti|Atletico(?= )(?! Mineiro| Nacional| Paranaense)', 'real-betis': 'Betis',
  'athletic-bilbao': 'Athletic Club|Athletic(?= )', 'real-sociedad': 'La Real', 'rayo-vallecano': 'Rayo', 'deportivo-a-coruna': 'Deportivo La Coruna|Depor',
  'racing-santander': 'Racing de Santander', 'celta-vigo': 'Celta', 'inter-milan': 'Inter(?! Miami| Kashi| Club)|Nerazzurri',
  'ac-milan': '(?<!Inter )Milan|Rossoneri', juventus: 'Juve|Bianconeri', roma: 'AS Roma|Giallorossi',
  'bayern-munich': 'Bayern(?! Leverkusen)|FCB Munchen', 'borussia-dortmund': 'Dortmund|BVB', 'bayer-leverkusen': 'Leverkusen',
  'eintracht-frankfurt': 'Frankfurt', 'vfb-stuttgart': 'Stuttgart', 'rb-leipzig': 'Leipzig', 'sc-freiburg': 'Freiburg', 'fc-augsburg': 'Augsburg',
  'werder-bremen': 'Werder|Bremen', 'tsg-hoffenheim': 'Hoffenheim', '1-fc-koln': 'Koln|FC Koeln|Cologne', 'mainz-05': 'Mainz',
  'hamburger-sv': 'HSV|Hamburg', 'sc-paderborn': 'Paderborn', 'schalke-04': 'Schalke', 'sv-elversberg': 'Elversberg',
  'borussia-monchengladbach': 'Monchengladbach|Gladbach', 'paris-saint-germain': 'PSG|Paris SG', marseille: 'OM', lyon: 'OL',
  persija: 'Persija Jakarta', persib: 'Persib Bandung|Maung Bandung', 'dewa-united-banten': 'Dewa United', 'bhayangkara-lampung': 'Bhayangkara',
  'borneo-samarinda': 'Borneo FC', 'isenmulang-kalteng': 'Isenmulang', 'semen-padang': 'Kabau Sirah', 'adhyaksa-bekasi': 'Adhyaksa',
  'barito-putera': 'Barito', 'rans-nusantara': 'RANS FC', psms: 'PSMS Medan', psis: 'PSIS Semarang',
};
/** Nama yang juga kata biasa atau nama kota: hanya dipercaya bila sumbernya memang meliput liga itu. */
const AMBIGU: Record<string, string> = {
  como: 'Como 1907', nice: 'OGC Nice', lens: 'RC Lens', brest: 'Stade Brestois', angers: 'Angers SCO', 'le-mans': 'Le Mans FC', monaco: 'AS Monaco',
  valencia: 'Valencia CF', roma: 'AS Roma', parma: 'Parma Calcio', malaga: 'Malaga CF', marseille: 'Olympique (?:de )?Marseille', lyon: 'Olympique Lyonnais',
  metz: 'FC Metz', lille: 'LOSC(?: Lille)?', strasbourg: 'RC Strasbourg', venezia: 'Venezia FC', troyes: 'ESTAC', rennes: 'Stade Rennais', toulouse: 'Toulouse FC',
  sevilla: 'Sevilla FC', 'man-utd': 'Manchester United|Man Utd|Man United', 'hull-city': 'Hull City', 'hamburger-sv': 'Hamburger SV|HSV', 'ac-milan': 'AC Milan|(?<!Inter )Milan',
  'de-red': 'De Red FC', 'java-united': 'Java United', garudayaksa: 'Garudayaksa', 'real-sociedad': 'Real Sociedad', 'athletic-bilbao': 'Athletic Bilbao|Athletic Club',
  'rayo-vallecano': 'Rayo Vallecano', 'mainz-05': 'Mainz 05', 'werder-bremen': 'Werder(?: Bremen)?', 'eintracht-frankfurt': 'Eintracht(?: Frankfurt)?',
};
const aman = (s: string) => polos(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pola = (isi: string) => new RegExp(`(?<![A-Za-z0-9-])(?:${isi})(?![A-Za-z0-9])`);
const POLA = Object.entries(KLUB).map(([k, v]) => {
  const longgar = pola([aman(v.nama), LAIN[k]].filter(Boolean).join('|'));
  return { k, liga: v.liga, longgar, ketat: AMBIGU[k] ? pola(AMBIGU[k]) : longgar };
});

/** Klub yang disebut di judul. `liga` adalah liga yang diliput sumbernya; media Indonesia ('id') menulis nama klub tanpa makna ganda. */
export function kenaliKlub(judul: string, liga: string, bahasa: string): string[] {
  const t = polos(judul);
  return POLA.filter((p) => {
    if (p.k === 'man-utd' && /\bMU\b/.test(t) && bahasa === 'id' && !/Madura/.test(t)) return true;
    return (p.liga === liga && p.k !== 'man-utd' ? p.longgar : p.ketat).test(t) || (bahasa === 'id' && p.k !== 'man-utd' && p.k !== 'como' && p.longgar.test(t));
  }).map((p) => p.k);
}

const WIKI = 'https://upload.wikimedia.org/wikipedia/';
/** Logo disimpan di situs sendiri: Wikimedia menolak bila puluhan gambar diminta sekaligus. */
export const logoKlub = (k: string) => (Object.hasOwn(KLUB, k) ? `/logo/${k}.webp` : undefined);
export const fotoStadion = (k: string) => { const u = KLUB[k]?.foto; return u && (u.startsWith('http') ? u : WIKI + u); };

export const namaKlub = (k: string) => KLUB[k]?.nama ?? k;
export const klubDariFpl = (kode: string) => Object.keys(KLUB).find((k) => KLUB[k].fpl === kode);
