import AboutCompany from '../../components/AboutCompany';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/about-company');
export const metadata = seo.metadata;

export default function AboutCompanyPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <AboutCompany />
    </>
  );
}
