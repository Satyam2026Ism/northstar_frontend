import React, { useState, useEffect, Suspense, lazy } from 'react';
import { ReactLenis, useLenis } from 'lenis/react';
import Header from './components/Header';
import {
  getAboutCompanyTargetSection,
  isSectionHash,
  scrollToSectionById,
  scrollToTopInstant,
} from './utils/hashNavigation';
import Hero from './components/Hero';
import CredentialBand from './components/CredentialBand';
import About from './components/About';
import Timeline from './components/Timeline';
import OngoingProjects from './components/OngoingProjects';
import CompletedProjects from './components/CompletedProjects';
import ProjectLogos from './components/ProjectLogos';
import WhyNorthstar from './components/WhyNorthstar';
import Testimonials from './components/Testimonials';
import Footer from './components/Footer';
import ScheduleVisitModal from './components/ScheduleVisitModal';
import { siteConfig } from './siteConfig';
import blogPosts from './data/blogPosts.json';
import { resolveRoute, hashToCleanPath, buildRouteSeoMeta, applySeoMeta } from './utils/seo';

const ComingSoon = lazy(() => import('./components/ComingSoon'));
const ProjectDetail = lazy(() => import('./components/ProjectDetail'));
const Careers = lazy(() => import('./components/Careers'));
const AboutCompany = lazy(() => import('./components/AboutCompany'));
const Leadership = lazy(() => import('./components/Leadership'));
const ContactUs = lazy(() => import('./components/ContactUs'));
const HomeLoanGuide = lazy(() => import('./components/HomeLoanGuide'));
const NriGuide = lazy(() => import('./components/NriGuide'));
const EmiCalculator = lazy(() => import('./components/EmiCalculator'));
const BlogListing = lazy(() => import('./components/BlogListing'));
const BlogPost = lazy(() => import('./components/BlogPost'));
const Awards = lazy(() => import('./components/Awards'));
const Gallery = lazy(() => import('./components/Gallery'));
const GalleryAdmin = lazy(() => import('./components/GalleryAdmin'));

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-bg text-muted text-sm font-body tracking-wider uppercase">
      Loading...
    </div>
  );
}

export default function App() {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname,
    hash: window.location.hash,
  }));

  useEffect(() => {
    const upgraded = hashToCleanPath(window.location.hash);
    if (upgraded) {
      window.history.replaceState({}, '', upgraded);
      const [uPath, uHash] = upgraded.split('#');
      setLocationState({ pathname: uPath.split('?')[0], hash: uHash ? `#${uHash}` : '' });
    }

    const syncLocation = () => {
      const nextUpgraded = hashToCleanPath(window.location.hash);
      if (nextUpgraded) {
        window.history.replaceState({}, '', nextUpgraded);
        const [uPath, uHash] = nextUpgraded.split('#');
        setLocationState({ pathname: uPath.split('?')[0], hash: uHash ? `#${uHash}` : '' });
      } else {
        setLocationState({
          pathname: window.location.pathname,
          hash: window.location.hash,
        });
      }
    };

    const handleClick = (e) => {
      const anchor = e.target.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href) return;
      if (anchor.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      if (href.startsWith('#')) {
        const cleanPath = hashToCleanPath(href);
        if (cleanPath) {
          e.preventDefault();
          window.history.pushState({}, '', cleanPath);
          const [uPath, uHash] = cleanPath.split('#');
          setLocationState({ pathname: uPath.split('?')[0], hash: uHash ? `#${uHash}` : '' });
          if (!uHash) scrollToTopInstant();
          return;
        }

        const currentRoute = resolveRoute(window.location.pathname, window.location.hash);
        if (currentRoute.view !== 'home') {
          const anchorId = href.slice(1);
          const targetOnPage = anchorId && document.getElementById(anchorId);
          if (!targetOnPage) {
            e.preventDefault();
            window.history.pushState({}, '', `/${href}`);
            setLocationState({ pathname: '/', hash: href });
            if (!anchorId || anchorId === 'top') {
              scrollToTopInstant();
            }
          }
        }
        return;
      }

      if (href.startsWith('/') && !href.startsWith('//') && !href.endsWith('.pdf')) {
        e.preventDefault();
        window.history.pushState({}, '', href);
        const [uPath, uHash] = href.split('#');
        setLocationState({ pathname: uPath.split('?')[0], hash: uHash ? `#${uHash}` : '' });
        if (!uHash) scrollToTopInstant();
      }
    };

    window.addEventListener('hashchange', syncLocation);
    window.addEventListener('popstate', syncLocation);
    document.addEventListener('click', handleClick);
    return () => {
      window.removeEventListener('hashchange', syncLocation);
      window.removeEventListener('popstate', syncLocation);
      document.removeEventListener('click', handleClick);
    };
  }, []);

  const route = resolveRoute(locationState.pathname, locationState.hash);
  const activeProject =
    route.view === 'project'
      ? siteConfig.projects.find((p) => p.id === route.id) || { id: route.id, name: route.id }
      : null;

  useEffect(() => {
    const isAdminRoute = route.view === 'admin';
    document.body.classList.toggle('northstar-route-admin', isAdminRoute);
    return () => document.body.classList.remove('northstar-route-admin');
  }, [route.view]);

  useEffect(() => {
    if (!isSectionHash(locationState.hash) && !getAboutCompanyTargetSection(locationState.hash)) {
      scrollToTopInstant();
    }

    const matchedBlog =
      route.view === 'blog-post'
        ? blogPosts.find((b) => b.slug === route.slug) || null
        : null;
    applySeoMeta(buildRouteSeoMeta(route, matchedBlog));
  }, [route.view, route.id, route.slug, route.canonicalPath, locationState.hash]);

  if (route.view === 'admin') {
    return (
      <Suspense fallback={<PageFallback />}>
        <GalleryAdmin />
      </Suspense>
    );
  }

  if (route.view !== 'home') {
    const isGallery = route.view === 'gallery';
    let pageContent = null;

    switch (route.view) {
      case 'project':
        pageContent = <ProjectDetail key={route.id} projectId={route.id} />;
        break;
      case 'about-company':
        pageContent = <AboutCompany />;
        break;
      case 'leadership':
        pageContent = <Leadership />;
        break;
      case 'awards':
        pageContent = <Awards />;
        break;
      case 'careers':
        pageContent = <Careers />;
        break;
      case 'contact':
        pageContent = <ContactUs type={route.type || 'general'} />;
        break;
      case 'home-loan-guide':
        pageContent = <HomeLoanGuide />;
        break;
      case 'nri-guide':
        pageContent = <NriGuide />;
        break;
      case 'emi-calculator':
        pageContent = <EmiCalculator />;
        break;
      case 'blog-post':
        pageContent = <BlogPost slug={route.slug} />;
        break;
      case 'blogs':
        pageContent = <BlogListing />;
        break;
      case 'gallery':
        pageContent = <Gallery />;
        break;
      case 'coming-soon':
        pageContent = <ComingSoon />;
        break;
      default:
        pageContent = null;
    }

    return (
      <div
        className={`${
          isGallery ? 'bg-[#141414] text-white' : 'bg-bg text-ink'
        } font-body text-base leading-relaxed flex flex-col min-h-screen`}
      >
        <Header />
        <Suspense fallback={<PageFallback />}>{pageContent}</Suspense>
        <Footer />
        <ScheduleVisitModal activeProject={activeProject} />
      </div>
    );
  }

  const lenisOptions = {
    lerp: 0.07,
    smoothWheel: true,
    wheelMultiplier: 1.1,
  };

  return (
    <ReactLenis root options={lenisOptions}>
      <HomeHashScrollHandler currentHash={locationState.hash} />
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
        <ScheduleVisitModal activeProject={activeProject} />
      </div>
    </ReactLenis>
  );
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
