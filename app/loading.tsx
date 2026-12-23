import { LayarTunggu } from '@/komponen/tunggu';
import { Band } from '@/komponen/ui';

/** Kerangka tampil seketika saat menu ditekan. Bila isinya belum datang, layar tunggu menutup seluruh layar. */
export default function Memuat() {
  return <><Band><div className="memuat" aria-hidden="true"><i className="jd" /><i /><i className="pdk" /><div className="g2"><i className="ktk" /><i className="ktk" /></div></div></Band><LayarTunggu /></>;
}
