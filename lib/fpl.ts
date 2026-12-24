import { ambilPasar, type Pasar } from './pasar.ts';
import { golHarapan, golLaga, kekuatanTim, proyeksikan, ringkasPekan, urutLettura, type Alasan, type Riwayat } from './proyeksi.ts';

const API = 'https://fantasy.premierleague.com/api';

export type Pemain = {
  id: number; n: string; t: string; pos: number; harga: number;
  /** Poin harapan GW berikutnya: proyeksi Lettura setelah dihitung, angka FPL sebelumnya. */ ep: number; epFpl: number; form: number; poin: number; menit: number;
  /** Harga saat musim dimulai. */ hargaAwal: number; kode: number; milik: number; status: string; peluang: number | null; kabar: string; xgi90: number;
  /** Proyeksi enam GW ke depan, peluang 10+ poin, peluang 3 poin atau kurang, dan peluang jadi starter (persen). */
  xp: number[]; p10: number; zonk: number; main: number; alasan: Alasan[];
  /** Poin GW berikutnya per sumber (SUMBER_POIN), dan kesiapan tiga GW ke depan dalam persen (-1 = tidak ada laga). */ rinci: number[]; siap: number[];
  /** Enam laga terakhir klubnya: poin (null = tidak bermain), poin dari gol dan assist di atas peluangnya, peluang (xG + xA), serta gol dan assist. */
  akhir: (number | null)[]; luck: number; xgi6: number; gi6: number;
  kuning: number; penalti: boolean; masuk: number; keluar: number; ubahHarga: number; kabarPada: string | null;
};
export type Laga = { gw: number | null; h: string; a: string; sh: number | null; sa: number | null; ko: string | null; usai: boolean; fh: number; fa: number };
export type Fpl = { gw: number | null; deadline: string | null; gwTerakhir: number | null; tim: Record<string, string>; kode: Record<string, number>; pemain: Pemain[]; laga: Laga[];
  /** Perkiraan gol dari odds, kunci: kode tuan rumah + kode tamu. */ pasar?: Pasar;
  /** Perkiraan gol tiap tim: enam GW ke depan (-1 = libur), dan rata-rata enam laga terakhir menurut lawannya. */ golTim: Record<string, number[]>; golLalu: Record<string, number>;
  prediksi: { h: string; a: string; ko: string | null; lh: number; la: number; sendiri: [number, number]; pasar: [number, number] | null }[];
  studi: { n: number; lanjut: number; zonk: number; ledak: number } | null;
  rata: Record<string, number>; manajer: number; chip: { nama: string; mulai: number; sampai: number }[];
};

export const POSISI = ['', 'Kiper', 'Bek', 'Gelandang', 'Penyerang'];

async function api<T>(jalur: string, segar?: number): Promise<T> {
  const r = await fetch(API + jalur, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Lettura/1.0)' }, signal: AbortSignal.timeout(15000),
    ...(segar ? { next: { revalidate: segar } } : { cache: 'no-store' as const }),
  });
  if (!r.ok) throw new Error(`FPL menjawab HTTP ${r.status}`);
  return r.json() as Promise<T>;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function ringkas(b: any, f: any[]): Fpl {
  const kode: Record<number, string> = Object.fromEntries(b.teams.map((t: any) => [t.id, t.short_name]));
  const lanjut = b.events.find((e: any) => e.is_next), kini = b.events.find((e: any) => e.is_current);
  return {
    gw: lanjut?.id ?? null, deadline: lanjut?.deadline_time ?? null, gwTerakhir: kini?.id ?? null,
    tim: Object.fromEntries(b.teams.map((t: any) => [t.short_name, t.name])),
    kode: Object.fromEntries(b.teams.map((t: any) => [t.short_name, t.code])),
    pemain: b.elements.filter((p: any) => !p.removed).map((p: any) => ({
      id: p.id, kode: p.code, n: p.web_name, t: kode[p.team], pos: p.element_type, harga: p.now_cost / 10, hargaAwal: (p.now_cost - (p.cost_change_start || 0)) / 10, ep: Number(p.ep_next) || 0, epFpl: Number(p.ep_next) || 0, xp: [], p10: 0, zonk: 0, main: 0, alasan: [], rinci: [], siap: [], akhir: [], luck: 0, xgi6: 0, gi6: 0, kuning: p.yellow_cards ?? 0, penalti: p.penalties_order === 1, masuk: p.transfers_in_event ?? 0, keluar: p.transfers_out_event ?? 0, ubahHarga: (p.cost_change_event ?? 0) / 10, kabarPada: p.news_added ?? null, form: Number(p.form) || 0,
      poin: p.total_points, menit: p.minutes, milik: Number(p.selected_by_percent) || 0, status: p.status,
      peluang: p.chance_of_playing_next_round, kabar: p.news ?? '', xgi90: Number(p.expected_goal_involvements_per_90) || 0,
    })),
    laga: f.map((x: any) => ({ gw: x.event, h: kode[x.team_h], a: kode[x.team_a], sh: x.team_h_score, sa: x.team_a_score, ko: x.kickoff_time, usai: !!(x.finished || x.finished_provisional), fh: x.team_h_difficulty, fa: x.team_a_difficulty })),
    golTim: {}, golLalu: {}, prediksi: [], studi: null, manajer: b.total_players ?? 0,
    rata: Object.fromEntries(b.events.filter((e: any) => e.finished || e.is_current).map((e: any) => [e.id, e.average_entry_score])),
    chip: (b.chips ?? []).map((c: any) => ({ nama: c.name, mulai: c.start_event, sampai: c.stop_event })),
  };
}

/** Mengambil data FPL lalu menghitung proyeksi. Riwayat pekan yang sudah final tidak diunduh lagi. */
/** Catatan enam laga terakhir tiap pemain, prediksi gol tiap laga, dan nasib pemain setelah meledak. */
export function lengkapi(d: Fpl, r: Riwayat): void {
  const gw = d.gw ?? 39, K = kekuatanTim(d, r, gw), b2 = (x: number) => Math.round(x * 100) / 100;
  const main: Record<string, number[]> = Object.fromEntries(Object.keys(d.tim).map((t) => [t, [...new Set(d.laga.filter((l) => l.usai && l.gw != null && r[l.gw] && (l.h === t || l.a === t)).map((l) => l.gw!))].sort((a, b) => a - b)]));
  let n = 0, lanjut = 0, zonk = 0, ledak = 0;
  for (const p of d.pemain) {
    const g = main[p.t] ?? [], enam = g.slice(-6).map((x) => r[x].p[p.id] ?? null), j = (i: number) => enam.reduce((s, c) => s + (c ? c[i] : 0), 0);
    p.akhir = enam.map((c) => c && c[13]); p.xgi6 = b2(j(2) + j(3)); p.gi6 = j(4) + j(5);
    p.luck = b2((j(4) - j(2)) * [0, 10, 6, 5, 4][p.pos] + (j(5) - j(3)) * 3);
    g.forEach((x, i) => { if ((r[x].p[p.id]?.[13] ?? 0) < 12) return; const c = g.slice(i + 1).map((y) => r[y].p[p.id]).find(Boolean); if (!c) return; n++; lanjut += c[13]; if (c[13] <= 3) zonk++; if (c[13] >= 10) ledak++; });
  }
  d.studi = n ? { n, lanjut: b2(lanjut / n), zonk: Math.round((100 * zonk) / n), ledak: Math.round((100 * ledak) / n) } : null;
  for (const t of Object.keys(d.tim)) {
    const gol = (l: Laga) => golLaga(K, d, l.h, l.a)[l.h === t ? 0 : 1], punya = d.laga.filter((l) => l.gw != null && (l.h === t || l.a === t));
    d.golTim[t] = [0, 1, 2, 3, 4, 5].map((i) => { const a = punya.filter((l) => l.gw === gw + i); return a.length ? b2(a.reduce((s, l) => s + gol(l), 0)) : -1; });
    const lalu = punya.filter((l) => l.usai).sort((a, b) => a.gw! - b.gw!).slice(-6);
    d.golLalu[t] = lalu.length ? b2(lalu.reduce((s, l) => s + gol(l), 0) / lalu.length) : 0;
  }
  d.prediksi = d.laga.filter((l) => l.gw === gw).map((l) => { const g = golLaga(K, d, l.h, l.a), s = golHarapan(K, l.h, l.a); return { h: l.h, a: l.a, ko: l.ko, lh: b2(g[0]), la: b2(g[1]), sendiri: [b2(s[0]), b2(s[1])] as [number, number], pasar: d.pasar?.[l.h + l.a] ?? null }; }).sort((a, b) => b.lh + b.la - a.lh - a.la);
}

export async function ambilFpl(lama: Riwayat = {}, pasarLama: Pasar = {}): Promise<{ isi: Fpl; riwayat: Riwayat }> {
  const [b, f] = await Promise.all([api<any>('/bootstrap-static/'), api<any[]>('/fixtures/')]);
  const isi = ringkas(b, f), pekan = b.events.filter((e: any) => e.finished || e.is_current) as any[];
  // Musim baru memakai nomor GW yang sama, jadi riwayat lama dibuang bila isinya lebih banyak dari pekan yang sudah berjalan.
  const riwayat: Riwayat = Object.keys(lama).length > pekan.length ? {} : { ...lama }, perlu = pekan.filter((e) => !riwayat[e.id]?.final);
  for (let i = 0; i < perlu.length; i += 6) await Promise.all(perlu.slice(i, i + 6).map(async (e) => { riwayat[e.id] = ringkasPekan(await api<any>(`/event/${e.id}/live/`), !!(e.finished && e.data_checked)); }));
  // Odds hanya menajamkan proyeksi. Kalau ESPN gagal, hitungan tetap jalan dengan odds yang sudah tersimpan.
  isi.pasar = await ambilPasar(isi.laga, pasarLama).catch((e) => { console.error('pasar', e); return pasarLama; });
  lengkapi(isi, riwayat);
  if (isi.gw) {
    const P = proyeksikan(isi, riwayat, isi.gw);
    for (const p of isi.pemain) { const x = P.get(p.id)!; Object.assign(p, x, { ep: x.xp[0] ?? 0 }); }
  }
  return { isi, riwayat };
}

/** Data disegarkan tiap 6 jam, dan tiap jam dalam 24 jam sebelum deadline. Kelonggaran 10 menit karena cron tidak selalu tepat. */
export function perluSegar(diperbarui: string | null, deadline: string | null, kini = Date.now()): boolean {
  if (!diperbarui) return true;
  const umur = kini - Date.parse(diperbarui), sisa = deadline ? Date.parse(deadline) - kini : Infinity;
  if (sisa <= 0) return umur >= 50 * 6e4;
  return umur >= (sisa <= 24 * 36e5 ? 50 * 6e4 : 6 * 36e5 - 10 * 6e4);
}

export type Klasemen = { t: string; main: number; m: number; s: number; k: number; gm: number; gk: number; poin: number };
export function klasemen(d: Fpl): Klasemen[] {
  const r: Record<string, Klasemen> = Object.fromEntries(Object.keys(d.tim).map((t) => [t, { t, main: 0, m: 0, s: 0, k: 0, gm: 0, gk: 0, poin: 0 }]));
  for (const l of d.laga) {
    if (!l.usai || l.sh == null || l.sa == null) continue;
    for (const [t, x, y] of [[l.h, l.sh, l.sa], [l.a, l.sa, l.sh]] as [string, number, number][]) {
      const o = r[t]; o.main++; o.gm += x; o.gk += y;
      if (x > y) { o.m++; o.poin += 3; } else if (x === y) { o.s++; o.poin++; } else o.k++;
    }
  }
  return Object.values(r).sort((a, b) => b.poin - a.poin || b.gm - b.gk - (a.gm - a.gk) || b.gm - a.gm || a.t.localeCompare(b.t));
}

export type JadwalTim = { t: string; rata: number; laga: { gw: number; lawan: string; kandang: boolean; sulit: number }[] };
export function jadwalTermudah(d: Fpl, n = 5): JadwalTim[] {
  if (!d.gw) return [];
  const dari = d.gw, sampai = d.gw + n - 1;
  return Object.keys(d.tim).map((t) => {
    const laga = d.laga.filter((l) => l.gw != null && l.gw >= dari && l.gw <= sampai && (l.h === t || l.a === t)).sort((a, b) => a.gw! - b.gw!)
      .map((l) => ({ gw: l.gw!, lawan: l.h === t ? l.a : l.h, kandang: l.h === t, sulit: l.h === t ? l.fh : l.fa }));
    return { t, laga, rata: laga.length ? laga.reduce((s, x) => s + x.sulit, 0) / laga.length : 9 };
  }).sort((a, b) => a.rata - b.rata || b.laga.length - a.laga.length);
}

export type Skuad = {
  id: number; nama: string; manajer: string; gw: number; poinGw: number; total: number; peringkat: number | null; bank: number; nilai: number;
  xi: Pemain[]; cadangan: Pemain[]; kapten: number | null;
  /** Harga jual tiap pemain: untung kenaikan harga hanya dihitung separuh. */ jual: Record<number, number>;
  /** Transfer gratis untuk GW berikutnya, chip yang sudah dipakai, dan catatan tiap GW. */ ft: number; chip: { nama: string; gw: number }[]; riwayat: { gw: number; poin: number; total: number; peringkat: number }[];
};

/** Bertambah satu tiap pekan, paling banyak lima, dan tidak berubah di pekan Wildcard atau Free Hit. */
export function transferGratis(h: { gw: number; pakai: number }[], chip: { nama: string; gw: number }[]): number {
  let ft = 1;
  h.slice(1).forEach((x) => { if (!chip.some((c) => c.gw === x.gw && (c.nama === 'wildcard' || c.nama === 'freehit'))) ft = Math.min(5, Math.max(0, ft - x.pakai) + 1); });
  return ft;
}
/** Harga jual dari harga beli dan harga sekarang, dalam juta. */
export const hargaJual = (beli: number, kini: number) => { const [b, k] = [Math.round(beli * 10), Math.round(kini * 10)]; return (k > b ? b + Math.floor((k - b) / 2) : k) / 10; };
export async function ambilSkuad(id: number, d: Fpl): Promise<Skuad> {
  const e = await api<any>(`/entry/${id}/`, 600), gw: number | null = e.current_event;
  if (!gw) throw new Error('Tim ini belum bermain musim ini.');
  const picks = (g: number) => api<any>(`/entry/${id}/event/${g}/picks/`, 600);
  const [kini, h, tr] = await Promise.all([picks(gw), api<any>(`/entry/${id}/history/`, 600), api<any[]>(`/entry/${id}/transfers/`, 600)]);
  const chip = h.chips.map((c: any) => ({ nama: c.name as string, gw: c.event as number })), bebas = new Set(chip.filter((c: any) => c.nama === 'freehit').map((c: any) => c.gw));
  // Pembelian terakhir tiap pemain. Pembelian saat Free Hit tidak dihitung, karena skuadnya kembali.
  const beli = new Map<number, number>();
  for (const t of [...tr].sort((a, b) => a.time.localeCompare(b.time))) if (!bebas.has(t.event)) beli.set(t.element_in, t.element_in_cost / 10);
  // Skuad Free Hit hanya berlaku satu GW, jadi skuad yang sebenarnya adalah skuad GW sebelumnya.
  const p = kini.active_chip === 'freehit' && gw > 1 ? await picks(gw - 1) : kini;
  const M = new Map(d.pemain.map((x) => [x.id, x]));
  const ambil = (dari: number, ke: number): Pemain[] => p.picks.filter((x: any) => x.position >= dari && x.position <= ke).map((x: any) => M.get(x.element)).filter(Boolean);
  const xi = ambil(1, 11), cadangan = ambil(12, 15);
  return {
    jual: Object.fromEntries([...xi, ...cadangan].map((x) => [x.id, hargaJual(beli.get(x.id) ?? x.hargaAwal, x.harga)])), chip, ft: transferGratis(h.current.map((c: any) => ({ gw: c.event, pakai: c.event_transfers })), chip),
    riwayat: h.current.map((c: any) => ({ gw: c.event, poin: c.points - c.event_transfers_cost, total: c.total_points, peringkat: c.overall_rank })),
    id, nama: e.name, manajer: `${e.player_first_name} ${e.player_last_name}`, gw, poinGw: kini.entry_history.points, total: kini.entry_history.total_points,
    peringkat: kini.entry_history.overall_rank, bank: p.entry_history.bank / 10, nilai: p.entry_history.value / 10,
    xi, cadangan, kapten: p.picks.find((x: any) => x.is_captain)?.element ?? null,
  };
}

export const fotoPemain = (p: Pemain) => `https://resources.premierleague.com/premierleague25/photos/players/110x140/${p.kode}.png`;
export const jersey = (d: Fpl, p: Pemain) => `https://fantasy.premierleague.com/dist/img/shirts/standard/shirt_${d.kode[p.t]}${p.pos === 1 ? '_1' : ''}-110.webp`;

/** XI terbaik menurut proyeksi (seri di bawah 0,3 poin ditentukan peluang 10+), dengan aturan formasi: 1 kiper, 3–5 bek, 2–5 gelandang, 1–3 penyerang. */
export function xiTerbaik(semua: Pemain[]): { xi: Pemain[]; cadangan: Pemain[]; total: number } {
  const u = (q: number) => urutLettura(semua.filter((p) => p.pos === q));
  const G = u(1), B = u(2), T = u(3), D = u(4);
  let baik: Pemain[] = [], total = -Infinity;
  for (let b = 3; b <= 5; b++) for (let t = 2; t <= 5; t++) {
    const s = 10 - b - t;
    if (s < 1 || s > 3 || !G.length || B.length < b || T.length < t || D.length < s) continue;
    const xi = [G[0], ...B.slice(0, b), ...T.slice(0, t), ...D.slice(0, s)], j = xi.reduce((x, p) => x + p.ep, 0);
    if (j > total) { total = j; baik = xi; }
  }
  const isi = new Set(baik.map((p) => p.id));
  return { xi: baik, cadangan: semua.filter((p) => !isi.has(p.id)).sort((a, b) => Number(a.pos === 1) - Number(b.pos === 1) || b.ep - a.ep), total: baik.length ? total : 0 };
}
