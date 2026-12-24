import { ImageResponse } from 'next/og';

export const alt = 'Lettura: berita bola, rumor transfer, dan proyeksi FPL';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" width="940" height="210" viewBox="0 0 715 160"><g fill="none" stroke="#ffe7df" stroke-width="30" stroke-miterlimit="8"><path d="M15 0V145H114M205 15H142V145H205M142 80H198M216 15H392M253 15V160M355 15V160M419 0V113A32 32 0 0 0 483 113V0M528 160V15H558A35 35 0 0 1 558 85H528M636 160V47A32 32 0 0 1 700 47V160M636 113H700"/><path d="M39 83.5A37.5 37.5 0 0 1 76.5 121" stroke="#ffdd33" stroke-width="75" stroke-dasharray="59 400"/></g><path fill="#ffe7df" d="M547 96H579L611 160H577Z"/></svg>`;

/** Gambar yang muncul saat tautan Lettura dibagikan di WhatsApp, X, dan lainnya. */
export default function Gambar() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 56, padding: '0 90px', background: '#0a3f94', color: '#ffe7df' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`data:image/svg+xml;base64,${Buffer.from(LOGO).toString('base64')}`} width={940} height={210} alt="" />
      <div style={{ display: 'flex', fontSize: 46 }}>Berita bola, rumor transfer, dan proyeksi FPL</div>
    </div>, size);
}
