import ContactUs from '../../components/ContactUs';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/contact');
export const metadata = seo.metadata;

export default function ContactPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <ContactUs type="general" />
    </>
  );
}
