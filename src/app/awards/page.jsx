import Awards from '../../components/Awards';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/awards');
export const metadata = seo.metadata;

export default function AwardsPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <Awards />
    </>
  );
}
