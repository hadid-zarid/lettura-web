import { bacaCedera, bacaTahap, bukanBola, type Berita } from './baca.ts';
import { JURNALIS, tierBerita, type Jurnalis } from './jurnalis.ts';
import { KLUB, kenaliKlub } from './klub.ts';

/** Hanya akun yang terverifikasi di Bluesky, atau yang sudah dipakai Radar versi pertama. Banyak akun tiruan memakai nama jurnalis. */
export const AKUN: Record<string, string> = {
  'David Ornstein': 'david-ornstein.bsky.social', 'Ben Jacobs': 'jacobsben.bsky.social', 'Adam Crafton': 'adamcrafton.bsky.social', 'Simon Collings': 'srcollings.bsky.social',
  'Charles Watts': 'charleswatts.bsky.social', 'Liam Twomey': 'liamtwomey.bsky.social', 'Nizaar Kinsella': 'nizaarkinsella.bsky.social', 'Jacob Steinberg': 'jacobsteinberg1.bsky.social',
  'James Pearce': 'jamespearcelfc.bsky.social', 'Ian Doyle': 'iandoylesport.bsky.social', 'Paul Gorst': 'ptgorst.bsky.social', 'David Lynch': 'davidlynchlfc.co.uk',
  'Patrick Boyland': 'paddyboyland.bsky.social', 'Tyrone Marshall': 'tymarshall-men.bsky.social', 'Jack Pitt-Brooke': 'jackpittbrooke.bsky.social', 'Jay Harris': 'jaydmharris.bsky.social',
  'Alasdair Gold': 'alasdairgold.bsky.social', 'George Caulkin': 'georgecaulkin.bsky.social', 'Chris Waugh': 'chrisdhwaugh.bsky.social', 'Lee Ryder': 'leeryder.bsky.social',
  'Jacob Tanswell': 'jacobtanswell.bsky.social', 'Andy Naylor': 'andynaylorbrighton.bsky.social', 'Beren Cross': 'berencross.bsky.social', 'Matt Woosnam': 'mattwoosie.bsky.social',
  'Michael Walker': 'mwalkerfoot.bsky.social', 'Pol Ballús': 'polballus.bsky.social', 'Dermot Corrigan': 'dermotmcorrigan.bsky.social', 'Seb Stafford-Bloor': 'sebsb.bsky.social', 'Manuel Veth': 'manuelveth.bsky.social',
};

type Isi = { reason?: unknown; reply?: unknown; post?: { uri?: string; record?: { text?: string; createdAt?: string; reply?: unknown; langs?: string[] }; embed?: { external?: { title?: string; thumb?: string } } } };

/** Judul artikel yang ditautkan lebih jelas daripada kalimat pancingan di kirimannya. Tanpa artikel: kalimat pokoknya saja, tanpa emoji, tautan, tagar penutup, dan sebutan akun. */
export function judulKiriman(teks: string, judulTautan = ''): string {
  const artikel = judulTautan.replace(/\s+/g, ' ').trim();
  if (artikel.length >= 30) return artikel.slice(0, 250);
  const bersih = teks.replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu, ' ').split(/\n+/).map((b) => b.replace(/https?:\/\/\S+|\b(?:www\.)?[\w-]+(?:\.[\w-]+)+\/\S*/g, '').replace(/(?:\s*[#@][\w.-]+)+\s*$/g, '').replace(/#(?=\w)/g, '').replace(/\s+/g, ' ').trim());
  const j = bersih.filter((b) => b && !/^(w\/|with @|via )/i.test(b)).join(' ').replace(/\s+/g, ' ').trim();
  if (j.length <= 200) return j;
  const potong = j.slice(0, 200), titik = Math.max(potong.lastIndexOf('. '), potong.lastIndexOf('! '), potong.lastIndexOf('? '));
  return titik > 60 ? potong.slice(0, titik + 1) : `${potong.slice(0, potong.lastIndexOf(' '))}…`;
}

export function bacaKiriman(feed: Isi[], j: Jurnalis, akun: string, kini = Date.now(), hari = 14): Berita[] {
  const hasil: Berita[] = [];
  for (const { reason, reply, post } of feed) {
    const r = post?.record, id = post?.uri?.split('/').pop(), w = Date.parse(r?.createdAt ?? '');
    // Balasan dan kiriman ulang bukan kabar dari jurnalisnya sendiri.
    if (reason || reply || r?.reply || !id || !w || kini - w > hari * 864e5) continue;
    const tautan = post!.embed?.external, judul = judulKiriman(r?.text ?? '', tautan?.title), liga = j.liput.map((c) => KLUB[c]?.liga ?? c).find((c) => c !== '*') ?? 'eng';
    if (judul.length < 25 || bukanBola(judul)) continue;
    const klub = kenaliKlub(judul, liga, 'en'), tahap = bacaTahap(judul), cedera = bacaCedera(judul), liput = j.liput.filter((c) => KLUB[c]);
    // Obrolan pribadi tidak menyebut klub dan tidak berisi kabar.
    if (!klub.length && !tahap && !cedera && !tautan) continue;
    if (!klub.length && liput.length === 1) klub.push(liput[0]);
    if (!klub.length && !tahap) continue;
    const media = `${j.nama}, Bluesky`, gambar = tautan?.thumb && /^https:\/\//.test(tautan.thumb) ? tautan.thumb : null;
    hasil.push({ tautan: `https://bsky.app/profile/${akun}/post/${id}`, judul, sumber: 'bluesky', media, tier: tierBerita({ judul, media, klub }, 3), bahasa: r?.langs?.[0]?.slice(0, 2) ?? 'en', terbit: new Date(Math.min(w, kini)).toISOString(), klub, liga: klub.length ? [...new Set(klub.map((k) => KLUB[k].liga))] : [liga], timnas: false, cedera, tahap, gambar });
  }
  return hasil;
}

/** Lima akun sekaligus, sesuai permintaan Bluesky supaya tidak membebani servernya. */
export async function ambilBluesky(): Promise<Berita[]> {
  const antre = Object.entries(AKUN), hasil: Berita[] = [];
  let gagal = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let a = antre.shift(); a; a = antre.shift()) try {
      const j = JURNALIS.find((x) => x.nama === a![0])!, r = await fetch(`https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?limit=40&filter=posts_no_replies&actor=${a[1]}`, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      hasil.push(...bacaKiriman(((await r.json()) as { feed?: Isi[] }).feed ?? [], j, a[1]));
    } catch { gagal++; }
  }));
  if (gagal > Object.keys(AKUN).length / 2) throw new Error(`${gagal} akun tidak terbaca`);
  return hasil;
}
