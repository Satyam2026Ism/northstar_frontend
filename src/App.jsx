import React, { useState, useEffect } from 'react'
import { ReactLenis, useLenis } from 'lenis/react'
import Header from './components/Header'
import {
  getAboutCompanyTargetSection,
  isAboutCompanyHash,
  isSectionHash,
  scrollToSectionById,
  scrollToTopInstant,
} from './utils/hashNavigation'
import Hero from './components/Hero'
import CredentialBand from './components/CredentialBand'
import About from './components/About'
import Timeline from './components/Timeline'
import OngoingProjects from './components/OngoingProjects'
import CompletedProjects from './components/CompletedProjects'
import ProjectLogos from './components/ProjectLogos'
import WhyNorthstar from './components/WhyNorthstar'
import Testimonials from './components/Testimonials'
import Footer from './components/Footer'
import ComingSoon from './components/ComingSoon'
import ProjectDetail from './components/ProjectDetail'
import Careers from './components/Careers'
import AboutCompany from './components/AboutCompany'
import Leadership from './components/Leadership'
import ContactUs from './components/ContactUs'
import HomeLoanGuide from './components/HomeLoanGuide'
import NriGuide from './components/NriGuide'
import EmiCalculator from './components/EmiCalculator'
import BlogListing from './components/BlogListing'
import BlogPost from './components/BlogPost'
import Awards from './components/Awards'
import Gallery from './components/Gallery'
import GalleryAdmin from './components/GalleryAdmin'

export default function App() {
  const [currentHash, setCurrentHash] = useState(window.location.hash);

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentHash(window.location.hash);
    };
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  useEffect(() => {
    const isAdminRoute =
      currentHash === '#admin' ||
      currentHash === '#gallery-admin' ||
      currentHash === '#cms';
    document.body.classList.toggle('northstar-route-admin', isAdminRoute);
    return () => document.body.classList.remove('northstar-route-admin');
  }, [currentHash]);

  useEffect(() => {
    if (!isSectionHash(currentHash) && !getAboutCompanyTargetSection(currentHash)) {
      scrollToTopInstant();
    }
  }, [currentHash]);

  if (currentHash.startsWith('#project/') || currentHash.startsWith('#sanctuary')) {
    const cleanHash = currentHash.startsWith('#sanctuary') ? 'sanctuary' : currentHash.replace('#project/', '');
    const projectId = cleanHash.split('?')[0].split('#')[0];
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <ProjectDetail key={projectId} projectId={projectId} />
        <Footer />
      </div>
    );
  }

  if (isAboutCompanyHash(currentHash)) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <AboutCompany targetSection={getAboutCompanyTargetSection(currentHash)} />
        <Footer />

      </div>
    );
  }

  if (currentHash === '#leadership' || currentHash === '#about-leadership') {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <Leadership />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#legacy' || 
    currentHash === '#awards' || 
    currentHash === '#about/awards' || 
    currentHash === '#about-awards' || 
    currentHash === '#recognition'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <Awards />
        <Footer />

      </div>
    );
  }

  if (currentHash === '#careers' || currentHash.startsWith('#careers')) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <Careers />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#contact' || 
    currentHash === '#contact-us' || 
    currentHash === '#contact/general-enquiry' || 
    currentHash === '#contact-general'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <ContactUs type="general" />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#contact/channel-partner' || 
    currentHash === '#contact-channel-partner' || 
    currentHash === '#channel-partner'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <ContactUs type="channel-partner" />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#contact/land-owner' || 
    currentHash === '#contact-land-owner' || 
    currentHash === '#land-owner' || 
    currentHash === '#joint-development'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <ContactUs type="land-owner" />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#contact/vendor' || 
    currentHash === '#contact-vendor' || 
    currentHash === '#vendor' || 
    currentHash === '#contractor'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <ContactUs type="vendor" />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#home-loan-guide' || 
    currentHash === '#resources/home-loan-guide' || 
    currentHash === '#loan-guide'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <HomeLoanGuide />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#nri-guide' || 
    currentHash === '#resources/nri-guide' || 
    currentHash === '#nri'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <NriGuide />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#emi-calculator' || 
    currentHash === '#calculator' || 
    currentHash === '#resources/emi-calculator'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <EmiCalculator />
        <Footer />

      </div>
    );
  }

  // Single Blog Post
  if (currentHash.startsWith('#blog/')) {
    const slug = currentHash.replace('#blog/', '');
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <BlogPost slug={slug} />
        <Footer />

      </div>
    );
  }

  // All Blogs Listing
  if (
    currentHash === '#blogs' || 
    currentHash === '#blog' || 
    currentHash === '#articles' || 
    currentHash === '#resources/blogs'
  ) {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <BlogListing />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#gallery' || 
    currentHash === '#project-gallery' || 
    currentHash === '#visual-gallery'
  ) {
    return (
      <div className="bg-[#141414] text-white font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <Gallery />
        <Footer />

      </div>
    );
  }

  if (
    currentHash === '#admin' ||
    currentHash === '#gallery-admin' ||
    currentHash === '#cms'
  ) {
    return <GalleryAdmin />;
  }

  if (currentHash === '#coming-soon') {
    return (
      <div className="bg-bg text-ink font-body text-base leading-relaxed flex flex-col min-h-screen">
        <Header />
        <ComingSoon />
        <Footer />
      </div>
    )
  }

  // Smooth scroll configuration
  const lenisOptions = {
    lerp: 0.07, // The lower the number, the smoother/heavier the scroll
    smoothWheel: true,
    wheelMultiplier: 1.1, // Slightly faster wheel speed for better UX
  };

  return (
    <ReactLenis root options={lenisOptions}>
      <HomeHashScrollHandler currentHash={currentHash} />
      <div className="bg-bg text-ink font-body text-base leading-relaxed overflow-x-hidden">
        <Header />
        <Hero />
        <CredentialBand />
        <About />
        <OngoingProjects />
        <CompletedProjects />
        <Timeline />
        <ProjectLogos />
        <WhyNorthstar />
        <Testimonials />
        <Footer />

      </div>
    </ReactLenis>
  )
}

function HomeHashScrollHandler({ currentHash }) {
  const lenis = useLenis();

  useEffect(() => {
    if (!isSectionHash(currentHash) || !lenis) return undefined;

    const sectionId = currentHash.slice(1);
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        scrollToSectionById(sectionId, lenis);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [currentHash, lenis]);

  return null;
}
