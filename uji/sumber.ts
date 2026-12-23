// Membaca semua sumber sungguhan sekaligus dan melaporkan hasilnya.
import { SUMBER } from '../lib/sumber.ts';
import { ambilUmpan, TAHAP } from '../lib/baca.ts';

const h = await Promise.allSettled(SUMBER.map(ambilUmpan));
const semua = h.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
h.forEach((r, i) => console.log(r.status === 'fulfilled' ? `ok     ${String(r.value.length).padStart(3)}  ${SUMBER[i].id}` : `GAGAL       ${SUMBER[i].id}: ${r.reason?.message}`));
console.log(`\n${h.filter((r) => r.status === 'fulfilled').length} dari ${SUMBER.length} sumber terbaca, ${semua.length} berita, ${semua.filter((x) => x.klub.length).length} dengan klub, ${semua.filter((x) => x.timnas).length} Timnas, ${semua.filter((x) => x.cedera).length} cedera`);
if (process.argv.includes('--contoh')) {
  for (let t = 7; t >= 1; t--) { console.log(`\n# ${TAHAP[t]} (${semua.filter((x) => x.tahap === t).length})`); semua.filter((x) => x.tahap === t).slice(0, 7).forEach((x) => console.log(' -', x.judul.slice(0, 120), JSON.stringify(x.klub))); }
  console.log('\n# Klub acak'); semua.filter((x) => x.klub.length).filter((_, i) => i % 29 === 0).slice(0, 30).forEach((x) => console.log(' -', x.sumber, '|', x.judul.slice(0, 100), JSON.stringify(x.klub)));
  console.log('\n# Timnas'); semua.filter((x) => x.timnas).slice(0, 8).forEach((x) => console.log(' -', x.judul.slice(0, 110)));
  console.log('\n# Cedera'); semua.filter((x) => x.cedera).slice(0, 8).forEach((x) => console.log(' -', x.judul.slice(0, 110)));
}
