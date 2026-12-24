import { teksJson } from '@/lib/seo';
export const DataSeo = ({ isi }: { isi: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: teksJson(isi) }} />;
