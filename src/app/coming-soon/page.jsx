import ComingSoon from '../../components/ComingSoon';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/coming-soon');
export const metadata = seo.metadata;

export default function ComingSoonPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <ComingSoon />
    </>
  );
}
