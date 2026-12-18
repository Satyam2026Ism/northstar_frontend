import NriGuide from '../../components/NriGuide';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/nri-guide');
export const metadata = seo.metadata;

export default function NriGuidePage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <NriGuide />
    </>
  );
}
