export type Sumber = {
  id: string; nama: string; url: string; bahasa: 'id' | 'en' | 'es' | 'it' | 'de' | 'fr'; tier: 1 | 2 | 3;
  liga: string; klub?: string; transfer?: boolean; campur?: boolean; google?: boolean; timnas?: boolean;
};

/** Google mengurutkan menurut kecocokan, bukan waktu. Rentang pendek membuat yang diambil memang berita baru. */
const gn = (q: string, w = 'hl=id&gl=ID&ceid=ID:id', hari = 2) => `https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${hari}d`)}&${w}`;
const EN = 'hl=en-GB&gl=GB&ceid=GB:en';

/** campur: sumber juga memuat olahraga lain, jadi hanya berita yang jelas sepak bola yang disimpan. */
export const SUMBER: Sumber[] = [
  { id: 'bbc', nama: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/football/rss.xml', bahasa: 'en', tier: 1, liga: 'eng' },
  { id: 'guardian', nama: 'The Guardian', url: 'https://www.theguardian.com/football/rss', bahasa: 'en', tier: 2, liga: 'eng' },
  { id: 'sky', nama: 'Sky Sports', url: 'https://www.skysports.com/rss/12040', bahasa: 'en', tier: 2, liga: 'eng', campur: true },
  { id: 'sky-transfer', nama: 'Sky Sports', url: 'https://www.skysports.com/rss/12691', bahasa: 'en', tier: 2, liga: 'eng', campur: true },
  { id: 'espn', nama: 'ESPN', url: 'https://www.espn.com/espn/rss/soccer/news', bahasa: 'en', tier: 2, liga: 'eng' },
  { id: 'talksport', nama: 'talkSPORT', url: gn('site:talksport.com/football', EN), bahasa: 'en', tier: 3, liga: 'eng', google: true },
  { id: 'mirror', nama: 'Mirror', url: 'https://www.mirror.co.uk/sport/football/?service=rss', bahasa: 'en', tier: 3, liga: 'eng' },
  { id: 'echo', nama: 'Liverpool Echo', url: 'https://www.liverpoolecho.co.uk/all-about/liverpool-fc?service=rss', bahasa: 'en', tier: 2, liga: 'eng', klub: 'liverpool' },
  { id: 'men', nama: 'Manchester Evening News', url: 'https://www.manchestereveningnews.co.uk/sport/football/?service=rss', bahasa: 'en', tier: 3, liga: 'eng' },
  { id: 'football-london', nama: 'football.london', url: 'https://www.football.london/?service=rss', bahasa: 'en', tier: 3, liga: 'eng' },
  { id: 'caughtoffside', nama: 'CaughtOffside', url: 'https://www.caughtoffside.com/feed/', bahasa: 'en', tier: 3, liga: 'eng', transfer: true },
  { id: 'teamtalk', nama: 'TEAMtalk', url: 'https://www.teamtalk.com/feed', bahasa: 'en', tier: 3, liga: 'eng', transfer: true },
  { id: 'football365', nama: 'Football365', url: 'https://www.football365.com/feed', bahasa: 'en', tier: 3, liga: 'eng' },

  { id: 'marca-madrid', nama: 'Marca', url: 'https://e00-marca.uecdn.es/rss/futbol/real-madrid.xml', bahasa: 'es', tier: 2, liga: 'esp', klub: 'real-madrid' },
  { id: 'marca-transfer', nama: 'Marca', url: 'https://e00-marca.uecdn.es/rss/futbol/mercado-fichajes.xml', bahasa: 'es', tier: 2, liga: 'esp', transfer: true },
  { id: 'as', nama: 'Diario AS', url: 'https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/subsection/primera/', bahasa: 'es', tier: 2, liga: 'esp' },
  { id: 'mundo', nama: 'Mundo Deportivo', url: 'https://www.mundodeportivo.com/rss/futbol/real-madrid', bahasa: 'es', tier: 3, liga: 'esp', klub: 'real-madrid' },
  { id: 'managing-madrid', nama: 'Managing Madrid', url: 'https://www.managingmadrid.com/rss/index.xml', bahasa: 'en', tier: 3, liga: 'esp', klub: 'real-madrid' },
  { id: 'football-espana', nama: 'Football España', url: 'https://www.football-espana.net/feed', bahasa: 'en', tier: 3, liga: 'esp' },

  { id: 'football-italia', nama: 'Football Italia', url: 'https://football-italia.net/feed/', bahasa: 'en', tier: 2, liga: 'ita' },
  { id: 'corriere', nama: 'Corriere dello Sport', url: 'https://www.corrieredellosport.it/rss/calcio', bahasa: 'it', tier: 2, liga: 'ita' },
  { id: 'tuttosport', nama: 'Tuttosport', url: 'https://www.tuttosport.com/rss/calcio', bahasa: 'it', tier: 3, liga: 'ita' },
  { id: 'tmw', nama: 'TuttoMercatoWeb', url: 'https://www.tuttomercatoweb.com/rss', bahasa: 'it', tier: 3, liga: 'ita' },
  { id: 'sempremilan', nama: 'SempreMilan', url: 'https://sempremilan.com/feed', bahasa: 'en', tier: 3, liga: 'ita', klub: 'ac-milan' },

  { id: 'kicker', nama: 'kicker', url: 'https://newsfeed.kicker.de/news/bundesliga', bahasa: 'de', tier: 2, liga: 'ger' },
  { id: 'bavarian', nama: 'Bavarian Football Works', url: 'https://www.bavarianfootballworks.com/rss/index.xml', bahasa: 'en', tier: 3, liga: 'ger', klub: 'bayern-munich' },

  { id: 'rmc', nama: 'RMC Sport', url: 'https://rmcsport.bfmtv.com/rss/football/', bahasa: 'fr', tier: 2, liga: 'fra' },
  { id: 'lequipe', nama: "L'Équipe", url: 'https://dwh.lequipe.fr/api/edito/rss?path=/Football/', bahasa: 'fr', tier: 1, liga: 'fra' },
  { id: 'footmercato', nama: 'Foot Mercato', url: 'https://www.footmercato.net/flux-rss', bahasa: 'fr', tier: 2, liga: 'fra', transfer: true },

  { id: 'detik', nama: 'detikSport', url: 'https://sport.detik.com/sepakbola/rss', bahasa: 'id', tier: 2, liga: 'idn' },
  { id: 'cnn-id', nama: 'CNN Indonesia', url: 'https://www.cnnindonesia.com/olahraga/rss', bahasa: 'id', tier: 2, liga: 'idn', campur: true },
  { id: 'liputan6', nama: 'Liputan6', url: 'https://feed.liputan6.com/rss/bola', bahasa: 'id', tier: 3, liga: 'idn', campur: true },
  { id: 'sindo', nama: 'SINDOnews', url: 'https://sports.sindonews.com/rss', bahasa: 'id', tier: 3, liga: 'idn', campur: true },
  { id: 'viva', nama: 'VIVA', url: 'https://www.viva.co.id/get/bola', bahasa: 'id', tier: 3, liga: 'idn', campur: true },
  { id: 'gn-super-league', nama: 'Google News: BRI Super League', url: gn('"BRI Super League"'), bahasa: 'id', tier: 3, liga: 'idn', google: true },
  { id: 'gn-liga2', nama: 'Google News: Liga 2', url: gn('"Pegadaian Championship" OR "Liga 2" sepak bola'), bahasa: 'id', tier: 3, liga: 'idn2', google: true },
  { id: 'gn-semen-padang', nama: 'Google News: Semen Padang', url: gn('"Semen Padang FC"', undefined, 5), bahasa: 'id', tier: 3, liga: 'idn2', google: true },
  { id: 'gn-hwg', nama: 'Google News: Here we go', url: gn('"here we go" Fabrizio Romano transfer', EN, 7), bahasa: 'en', tier: 3, liga: 'eng', google: true, transfer: true },
  { id: 'gn-jurnalis-1', nama: 'Google News: Jurnalis', url: gn('"David Ornstein" OR "Ben Jacobs" OR "Matt Law" OR "Sami Mokbel" OR "Ekrem Konur" OR "Rudy Galetti" OR "Graeme Bailey" OR "Sacha Tavolieri"', EN), bahasa: 'en', tier: 3, liga: 'eng', google: true },
  { id: 'gn-jurnalis-2', nama: 'Google News: Jurnalis', url: gn('"Di Marzio" OR "Matteo Moretto" OR "Nicolò Schira" OR "Alfredo Pedullà" OR "Romeo Agresti"', 'hl=it&gl=IT&ceid=IT:it'), bahasa: 'it', tier: 3, liga: 'ita', google: true },
  { id: 'gn-jurnalis-3', nama: 'Google News: Jurnalis', url: gn('"Florian Plettenberg" OR "Christian Falk" OR "Mario Cortegana" OR "Fabrice Hawkins" OR "Santi Aouna"', EN), bahasa: 'en', tier: 3, liga: 'eng', google: true },
  { id: 'gn-bursa', nama: 'Google News: Bursa Eropa', url: gn('football transfer January (talks OR bid OR agreement OR medical)', EN), bahasa: 'en', tier: 3, liga: 'eng', google: true, transfer: true },
  { id: 'gn-bursa-id', nama: 'Google News: Bursa Indonesia', url: gn('("bursa transfer" OR "resmi gabung" OR dirumorkan) ("Super League" OR "Liga 2")'), bahasa: 'id', tier: 3, liga: 'idn', google: true, transfer: true },
  { id: 'gn-timnas', nama: 'Google News: Timnas', url: gn('"Timnas Indonesia"'), bahasa: 'id', tier: 3, liga: 'idn', google: true, timnas: true },
  // Dibaca lewat lib/bluesky.ts, bukan RSS.
  { id: 'bluesky', nama: 'Bluesky jurnalis', url: 'https://public.api.bsky.app', bahasa: 'en', tier: 2, liga: 'eng' },
];
