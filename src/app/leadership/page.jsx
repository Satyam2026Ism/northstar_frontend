import Leadership from '../../components/Leadership';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/leadership');
export const metadata = seo.metadata;

export default function LeadershipPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <Leadership />
    </>
  );
}
