'use client';
export default function Galat({ reset }: { reset: () => void }) {
  return (
    <section className="band"><div className="in">
      <h1>Data gagal dimuat</h1>
      <p>Biasanya karena database belum tersambung atau sedang dijeda. Kalau situs baru dipasang, cek lagi variabel di Vercel dan langkah SQL di PANDUAN.md.</p>
      <button className="tbl1" type="button" onClick={reset}>Coba lagi</button>
    </div></section>
  );
}
