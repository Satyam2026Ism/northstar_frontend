import HomeLoanGuide from '../../components/HomeLoanGuide';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/home-loan-guide');
export const metadata = seo.metadata;

export default function HomeLoanGuidePage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <HomeLoanGuide />
    </>
  );
}
