import { XMLParser } from 'fast-xml-parser';
import { jurnalisPenulis, tierBerita } from './jurnalis.ts';
import { KLUB, kenaliKlub, polos } from './klub.ts';
import type { Sumber } from './sumber.ts';

export type Berita = {
  tautan: string; judul: string; sumber: string; media: string; tier: number; bahasa: string; terbit: string;
  klub: string[]; liga: string[]; timnas: boolean; cedera: boolean; tahap: number; gambar: string | null;
};

export const TAHAP = ['', 'Dikaitkan', 'Diminati', 'Negosiasi', 'Tawaran masuk', 'Sepakat', 'Tes medis', 'Resmi'];

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', eacute: 'é', egrave: 'è', agrave: 'à', aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', ouml: 'ö', auml: 'ä', ccedil: 'ç', ugrave: 'ù', ograve: 'ò', euro: '€', pound: '£' };
const huruf = (n: number) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
const buka = (s: string) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => (h ? huruf(parseInt(h, 16)) : d ? huruf(+d) : ENT[n] ?? m));
export const bersih = (s: unknown) => buka(buka(teks(s))).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function teks(v: unknown): string {
  if (Array.isArray(v)) return teks(v[0]);
  if (v && typeof v === 'object') return teks((v as Record<string, unknown>)['#text'] ?? '');
  return v == null ? '' : String(v);
}
const daftar = <T,>(v: T | T[] | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: false, parseTagValue: false });

const BOLA = /\b(sepak ?bola|liga|piala|gol|striker|bek|gelandang|kiper|pelatih|timnas|football|premier league|champions|transfer|super league|laliga|serie a|bundesliga|fifa|uefa|afc|aff)\b/i;
const LAIN = /\b(basket|baloncesto|euroliga|euroleague|nba|ibl|moto ?gp|formula 1|f1|voli|proliga|bulu ?tangkis|badminton|bwf|tenis|tennis|petinju|tinju|boxing|ufc|mma|golf|cricket|rugby|darts|nfl|padel|futsal|esports?|mobile legends|snooker|cycling|tour de france)\b/i;
const TIMNAS = /\b(timnas (indonesia|u-?\d+|putri|garuda)|tim nasional indonesia|skuad garuda|garuda (muda|pertiwi)|john herdman)\b/i;
const NEGARA_LAIN = /\btimnas (?!indonesia|u-?\d|putri|garuda|senior)[a-z]+/i;
const CEDERA = /\b(injur(y|ies|ed)|ruled out (for|until|through|of|with)|sidelined|hamstring|acl(?= (?:injur|tear|rupture|surgery|damage|blow))|(?:torn|ruptured|his|damaged) acl|lesion(es|ado|ada)?|infortun\w*|bless(ure|ures|e|es)|verletz\w*|cedera|pulih|baja (de|para)|kreuzband\w*)\b/i;
export const bacaCedera = (judul: string) => CEDERA.test(polos(judul));
export const bukanBola = (judul: string) => LAIN.test(polos(judul));
/** Halaman profil footballtransfers.com terus muncul di Google sebagai berita baru, padahal transfernya sudah bertahun-tahun lalu. */
export const halamanLama = (b: { judul: string; media: string }) => /footballtransfers\.com$/i.test(b.media) && /^confirmed:/i.test(b.judul);
export const KONTRAK = /\b(new (deal|contract)|contract (extension|renewal)|extends? (his )?(contract|stay)|renova\w*|rinnov\w*|prolong\w*|verlanger\w*|perpanjang\w*)\b/i;
const TRANSFER = /\b(transfers?|joins?|sign(s|ed|ing|ings)?|loan|move|swoop|fee|fichaje?s?|fichar|ficha|traspaso|cesion|mercado|(calcio)?mercato|prestito|cessione|acquist\w*|wechsel\w*|ablose|leihe|recrue\w*|pret|bursa|rekrut\w*|gaet|datangkan|boyong|pinjam\w*|gabung|striker|winger|midfielder|defender|goalkeeper)\b|[£€]\s?\d/i;

const TAHAPAN: [number, RegExp][] = [
  [7, /\b(completes? (his |a |the )?(\S+ )?(move|transfer|signing|switch|loan)|complete (the )?signing|(signs|signed) (for|from)|joins? \S+.* (on loan|from)|officially (joins?|signs?)|ficha por|oficial:|ufficiale:|officiel ?:|offiziell:|resmi (rekrut|gabung|bergabung|datangkan|mendatangkan|merekrut|gaet|menggaet|pinjam\w*|berseragam|dapatkan|perkenalkan|milik))\b|^(official|confirmed|oficial|ufficiale|officiel|offiziell|resmi)\s*[:,!].*\b(joins?|signs?|signed|signing|loan|transfer|ficha\w*|cedido|traspaso|prestito|acquist\w*|recrue|pret|wechselt|gabung|rekrut)\b/i],
  [6, /\b(medicals?|reconocimiento medico|visite? medic\w*|medizincheck|tes medis)\b/i],
  [5, /\b(here we go|done deal|(agrees?|agreed) (a |an |the )?(\S+ )?(deal|fee|terms|transfer|move|personal terms)|agree[sd]? to (join|sign)|reach(es|ed)? (an? )?(full |verbal |total )?agreement|(deal|fee|terms|move|transfer) (is |has been )?agreed|acuerdo (total|cerrado|con|por)|accordo (raggiunto|totale|con|per)|accord (trouve|total|avec)|einigung|sepakat (gabung|harga|dengan|transfer)|capai kesepakatan)\b/i],
  [4, /\b(bids?(?! to\b)|offers? (of|for|from|worth|accepted|rejected|made|tabled|submitted)|(an?|new|final|opening|improved|first|formal|[£€]\S+) offer|oferta|offerta|offre|angebot|tawaran|ajukan|menawar)\b/i],
  [3, /\b(talks|negotiat\w*|negocia\w*|trattativ\w*|negociation\w*|verhandl\w*|negosiasi|pembicaraan|discussions)\b/i],
  [2, /\b(interest(ed)?|targets?|targeting|wants?|eye(s|ing)?|monitor\w*|pursu\w*|chase|race (for|to)|keen on|interes\w*|quiere|pretende|obiettivo|piace|vuole|piste|vise|interesse|(moves?|decision|plans?) to sign|incar\w*|minat\w*|bidik\w*|buru|lirik)\b/i],
  [1, /\b(link(s|ed) (with|to)|rumou?rs?|rumor\w*|gossip|could (join|leave|sign)|set to (join|leave|sign)|(tipped|willing|favou?rites?|chance|opportunity) to sign|suena|vicino a|dikaitkan|dirumorkan|dikabarkan (gabung|pindah|ke))\b/i],
];

/** Berita pelatih dan direktur memakai kata yang sama dengan transfer pemain, tetapi bukan transfer pemain. */
const PELATIH = /\b((next|new|as|interim|calon|jadi) (\S+ ){0,3}(manager|head coach|coach|boss|director|pelatih)|(manager|coach) (search|job|hunt)|sporting director|bursa pelatih|(nuevo|nuovo|nouvel|neuer) (entrenador|allenatore|entraineur|trainer))\b/i;
const ANDAI = /\b(could|may|might|should|would|ready to|urged?s?|hopes?|suggestion|podria|potrebbe|pourrait|konnte|bisa|berpeluang)\b/i;

/** Tahap transfer 0–7. Kata seperti "offer" atau "interest" baru dihitung bila judulnya memang soal transfer. */
export function bacaTahap(judul: string, sumberTransfer = false): number {
  const t = polos(judul);
  if (KONTRAK.test(t) || PELATIH.test(t)) return 0;
  let t0 = TAHAPAN.find(([, p]) => p.test(t))?.[0] ?? 0;
  if (t0 === 7 && /\bagree[sd]? to (join|sign)\b/i.test(t)) t0 = 5;
  // Baru berusaha atau hampir, belum selesai.
  if (t0 === 7 && /\b(push(es|ing)?|set|hop(e|es|ing)|clos(e|er|ing)( in)?|near(s|ing)?|ready|aim(s|ing)?|try(ing)?|bid|race|expected|poised|want(s|ing)?|look(s|ing)?|eye(s|ing)?) (to|on) (complet|sign|join)/i.test(t)) t0 = 4;
  if (t0 === 5 && /\b(no habra|there will be no|no) .?here we go\b/i.test(t)) t0 = 1;
  if (t0 >= 3 && t0 <= 5 && ANDAI.test(t)) t0 = 2;
  if (t0 === 6 && /visite mediche|tes medis|medizincheck|reconocimiento medico/i.test(t)) return 6;
  if (t0 >= 6) return t0 === 6 && !TRANSFER.test(t) && !sumberTransfer ? 0 : t0;
  if (t0 >= 1) return sumberTransfer || TRANSFER.test(t) || /here we go/i.test(t) ? t0 : 0;
  return sumberTransfer && TRANSFER.test(t) ? 1 : 0;
}

/** Beberapa media hanya mencantumkan foto kecil, padahal ukuran lebih besarnya ada di alamat yang sama. */
export const besarkan = (u: string) => u.replace(/(ichef\.bbci\.co\.uk\/ace\/standard\/)240\//, '$1800/').replace(/(estaticos-marca\.com\/.+)_150x0\./, '$1_660x0.')
  .replace(/(akcdn\.detik\.net\.id\/.+[?&]w=)360\b/, '$1700').replace(/(\/uploads\/.+)-[12]\d\dx[12]\d\d(\.\w+)$/, '$1$2');

/** Foto yang disertakan media di RSS-nya sendiri. Yang terlebar dipilih, dan hanya https. */
function cariGambar(i: Record<string, unknown>): string | null {
  type Isi = Record<string, unknown>;
  const grup = daftar<Isi>(i['media:group'] as Isi).flatMap((g) => daftar<Isi>(g['media:content'] as Isi));
  const calon = [...daftar<Isi>(i['media:content'] as Isi), ...grup, ...daftar<Isi>(i.enclosure as Isi), ...daftar<Isi>(i['media:thumbnail'] as Isi)]
    .filter((x) => x && typeof x === 'object' && !/video|audio/.test(`${x['@type'] ?? ''}${x['@medium'] ?? ''}`))
    .map((x) => ({ u: buka(String(x['@url'] ?? '')), w: Number(x['@width']) || 0 })).filter((x) => /^https:\/\//.test(x.u) && !/\.(mp4|m3u8|mp3)\b/.test(x.u));
  const muat = calon.filter((x) => x.w <= 1400).sort((a, b) => b.w - a.w)[0] ?? calon[0];
  const dalam = /<img[^>]+src=["'](https:\/\/[^"']+)/i.exec(buka(teks(i['content:encoded'] ?? '') || teks(i.description ?? '') || teks(i.content ?? '')))?.[1];
  const u = muat?.u ?? (dalam && !/pixel|feedburner|1x1/.test(dalam) ? buka(dalam) : null);
  return u && u.length < 1000 ? besarkan(u) : null;
}

export function bacaUmpan(xml: string, s: Sumber, kini = Date.now(), hari = 14): Berita[] {
  const d = parser.parse(xml);
  const item = daftar<Record<string, unknown>>(d?.rss?.channel?.item ?? d?.['rdf:RDF']?.item ?? d?.feed?.entry);
  const hasil = new Map<string, Berita>();
  for (const i of item) {
    let judul = bersih(i.title);
    let tautan = '';
    if (typeof i.link === 'string') tautan = i.link;
    else {
      const l = daftar<Record<string, unknown>>(i.link as Record<string, unknown>[]);
      const pilih = l.find((x) => typeof x === 'object' && (!x['@rel'] || x['@rel'] === 'alternate')) ?? l[0];
      tautan = pilih && typeof pilih === 'object' ? String(pilih['@href'] ?? teks(pilih)) : teks(pilih);
    }
    tautan = buka(tautan).trim();
    if (!judul || !/^https?:\/\//i.test(tautan) || tautan.length > 2000) continue;
    let media = s.nama;
    if (s.google) {
      media = bersih(i.source) || 'Google News';
      if (judul.endsWith(` - ${media}`)) judul = judul.slice(0, -media.length - 3);
    }
    const w = Date.parse(teks(i.pubDate ?? i.published ?? i['dc:date'] ?? i.updated));
    if (!w || kini - w > hari * 864e5) continue;
    const p = polos(judul);
    if (LAIN.test(p) || halamanLama({ judul, media })) continue;
    const klub = kenaliKlub(judul, s.liga, s.bahasa);
    const timnas = TIMNAS.test(p) || (!!s.timnas && /timnas|garuda/i.test(p) && !NEGARA_LAIN.test(p));
    if (s.campur && !klub.length && !timnas && !BOLA.test(p)) continue;
    if (s.klub && !klub.length) klub.push(s.klub);
    const liga = [...new Set(klub.map((k) => KLUB[k].liga))];
    if (!liga.length && !timnas && (s.liga !== 'idn' || s.id === 'gn-super-league')) liga.push(s.liga);
    const pg = daftar(i['dc:creator'] ?? i.author)[0] as unknown, penulis = jurnalisPenulis(bersih(pg && typeof pg === 'object' && 'name' in pg ? pg.name : pg));
    if (penulis) media = `${penulis.nama}, ${media}`;
    hasil.set(tautan, {
      tautan, judul: judul.slice(0, 400), sumber: s.id, media: media.slice(0, 80), tier: tierBerita({ judul, media, klub }, s.tier), bahasa: s.bahasa,
      terbit: new Date(Math.min(w, kini)).toISOString(), klub, liga, timnas, cedera: CEDERA.test(p), tahap: bacaTahap(judul, s.transfer), gambar: s.google ? null : cariGambar(i),
    });
  }
  return [...hasil.values()];
}

export async function ambilUmpan(s: Sumber): Promise<Berita[]> {
  const r = await fetch(s.url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RSSReader/1.0)', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' },
    signal: AbortSignal.timeout(15000), cache: 'no-store',
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const b = await r.arrayBuffer();
  const awal = new TextDecoder('latin1').decode(b.slice(0, 200));
  const set = /encoding=["']([\w-]+)/i.exec(awal)?.[1] ?? /charset=([\w-]+)/i.exec(r.headers.get('content-type') ?? '')?.[1] ?? 'utf-8';
  let xml: string;
  try { xml = new TextDecoder(set).decode(b); } catch { xml = new TextDecoder().decode(b); }
  const a = bacaUmpan(xml, s);
  if (!a.length && !/<(rss|feed|rdf:RDF)[\s>]/i.test(xml)) throw new Error('Isinya bukan RSS');
  return a;
}

/** Pilih berita tanpa cerita kembar: judul yang kata pentingnya separuh sama dianggap satu cerita. */
export function tanpaKembar<T extends { judul: string }>(a: T[], n: number): T[] {
  const out: T[] = [], kata: Set<string>[] = [];
  for (const i of a) {
    const w = new Set(polos(i.judul).toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 3));
    if (kata.some((v) => { const s = [...w].filter((x) => v.has(x)).length; return s >= 3 && s >= 0.5 * Math.min(w.size, v.size); })) continue;
    out.push(i); kata.push(w);
    if (out.length >= n) break;
  }
  return out;
}
