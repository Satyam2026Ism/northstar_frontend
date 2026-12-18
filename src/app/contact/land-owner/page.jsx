import ContactUs from '../../../components/ContactUs';
import JsonLd from '../../../components/JsonLd';
import { buildNextPageSeo } from '../../../utils/nextSeo';

const seo = buildNextPageSeo('/contact/land-owner');
export const metadata = seo.metadata;

export default function LandOwnerContactPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <ContactUs type="land-owner" />
    </>
  );
}
