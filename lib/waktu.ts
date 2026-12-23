const wib = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', ...o });
export const lengkap = (d: string) => wib(d, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' WIB';
export const pendek = (d: string) => wib(d, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export function lalu(d: string) {
  const m = (Date.now() - Date.parse(d)) / 6e4;
  return m < 5 ? 'baru saja' : m < 60 ? `${Math.round(m)} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`;
}
export function sisa(d: string) {
  const j = Math.floor((Date.parse(d) - Date.now()) / 36e5);
  return j < 0 ? 'sudah lewat' : j < 1 ? 'kurang dari 1 jam lagi' : j < 48 ? `${j} jam lagi` : `${Math.floor(j / 24)} hari ${j % 24} jam lagi`;
}
export const des = (x: number, n = 1) => x.toFixed(n).replace('.', ',');
export const des2 = (x: number) => des(x, 2);
export const tanggal = (d: string) => wib(d, { weekday: 'long', day: 'numeric', month: 'long' });
export const jam = (d: string) => wib(d, { hour: '2-digit', minute: '2-digit' });
export const tanggalPendek = (d: string) => wib(d, { day: 'numeric', month: 'short' });
export const tanggalLahir = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
