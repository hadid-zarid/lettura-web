import type { Metadata } from 'next';
import { seo } from '@/lib/seo';
import { Band } from '@/komponen/ui';
import { ambilFplTersimpan, ambilStatus } from '@/lib/data';
import { SUMBER } from '@/lib/sumber';
import { lalu } from '@/lib/waktu';

export const metadata: Metadata = seo({ judul: 'Sumber berita dan data', uraian: 'Daftar media dan sumber data yang dibaca Lettura, dan kapan terakhir diperbarui.', jalur: '/tentang' });
export const dynamic = 'force-dynamic';

export default async function Tentang() {
  const [{ sumber, log }, fpl] = await Promise.all([ambilStatus(), ambilFplTersimpan()]);
  const S = new Map(sumber.map((s) => [s.sumber, s])), ok = SUMBER.filter((s) => S.has(s.id) && !S.get(s.id)!.galat).length;
  const berita = log.find((l) => l.tugas === 'berita');
  return (
    <>
      <Band>
        <h1>{ok} dari {SUMBER.length} sumber terbaca</h1>
        <p style={{ marginTop: 16 }}>Berita terakhir diambil {berita ? lalu(berita.selesai) : 'belum pernah'}. Data FPL terakhir diambil {fpl ? lalu(fpl.diperbarui) : 'belum pernah'}.</p>
        <p>Selama situs dibuka, berita diperbarui sendiri tiap 10 menit. Setelah terpasang di Vercel, berita juga diambil tiap 30 menit walau tidak ada yang membuka, jadwal dan klasemen tiap jam. FPL tiap 6 jam, dan tiap jam dalam 24 jam sebelum deadline.</p>
      </Band>
      <Band><div className="g2 kiri">
        <div><h2>Sumber berita</h2><div className="scroll"><table>
          <thead><tr><th>Sumber</th><th className="n">Tier</th><th className="n">Berita</th><th>Keadaan</th></tr></thead>
          <tbody>{SUMBER.map((s) => { const x = S.get(s.id); return <tr key={s.id}><td><b>{s.nama}</b> <small>{s.id}</small></td><td className="n">{s.tier}</td><td className="n">{x?.jumlah ?? '-'}</td><td>{!x ? <span className="t">belum dicoba</span> : x.galat ? <><span className="t r">gagal</span> <small>{x.galat}. {x.berhasil ? `Terakhir berhasil ${lalu(x.berhasil)}.` : 'Belum pernah berhasil.'}</small></> : <span className="t g">terbaca</span>}</td></tr>; })}</tbody>
        </table></div></div>
        <div><h2>Tugas terakhir</h2>{log.length ? <ul className="l">{log.map((l, i) => <li key={i}><span><b>{({ fpl: 'FPL', laga: 'Jadwal', pemain: 'Pemain' } as Record<string, string>)[l.tugas] ?? 'Berita'}</b> <small>{lalu(l.selesai)}</small><br /><small>{l.catatan}</small></span><span className={`t ${l.berhasil ? 'g' : 'r'}`}>{l.berhasil ? 'berhasil' : 'gagal'}</span></li>)}</ul> : <p className="mut">Belum ada tugas yang berjalan.</p>}
          <h2 style={{ marginTop: 36 }}>Arti tier</h2><dl><dt>Tier 1</dt><dd>Media yang paling jarang meleset.</dd><dt>Tier 2</dt><dd>Media besar, tetapi tidak selalu yang pertama tahu.</dd><dt>Tier 3</dt><dd>Media yang sering memuat gosip, dan Google News.</dd></dl></div>
      </div></Band>
    </>
  );
}
