/** Dipasang ulang setiap pindah halaman, sehingga isi halaman baru masuk dengan halus. */
export default function Peralihan({ children }: { children: React.ReactNode }) {
  return <div className="masuk">{children}</div>;
}
