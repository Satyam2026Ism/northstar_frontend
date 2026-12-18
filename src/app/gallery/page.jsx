import Gallery from '../../components/Gallery';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/gallery');
export const metadata = seo.metadata;

export default function GalleryPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <Gallery />
    </>
  );
}
