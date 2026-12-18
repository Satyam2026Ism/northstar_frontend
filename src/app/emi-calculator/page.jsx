import EmiCalculator from '../../components/EmiCalculator';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/emi-calculator');
export const metadata = seo.metadata;

export default function EmiCalculatorPage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <EmiCalculator />
    </>
  );
}
