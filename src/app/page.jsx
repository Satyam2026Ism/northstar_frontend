import Hero from '../components/Hero';
import CredentialBand from '../components/CredentialBand';
import About from '../components/About';
import OngoingProjects from '../components/OngoingProjects';
import CompletedProjects from '../components/CompletedProjects';
import Timeline from '../components/Timeline';
import ProjectLogos from '../components/ProjectLogos';
import WhyNorthstar from '../components/WhyNorthstar';
import Testimonials from '../components/Testimonials';
import JsonLd from '../components/JsonLd';
import { buildNextPageSeo } from '../utils/nextSeo';

const seo = buildNextPageSeo('/');

export const metadata = seo.metadata;

export default function HomePage() {
  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <main className="w-full overflow-x-clip">
        <Hero />
        <CredentialBand />
        <About />
        <OngoingProjects />
        <CompletedProjects />
        <Timeline />
        <ProjectLogos />
        <WhyNorthstar />
        <Testimonials />
      </main>
    </>
  );
}
