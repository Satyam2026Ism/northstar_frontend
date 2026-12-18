import ContactUs from '../../../components/ContactUs';
import JsonLd from '../../../components/JsonLd';
import { buildNextPageSeo } from '../../../utils/nextSeo';

const seo = buildNextPageSeo('/contact/channel-partner');
export const metadata = seo.metadata;

export default function ChannelPartnerContactPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <ContactUs type="channel-partner" />
    </>
  );
}
