import Careers from '../../components/Careers';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/careers');
export const metadata = seo.metadata;

export default function CareersPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <Careers />
    </>
  );
}
