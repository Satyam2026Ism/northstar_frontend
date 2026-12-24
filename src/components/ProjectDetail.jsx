'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { projectsData } from '../data/projectsData';
import { siteConfig } from '../siteConfig';
import AmenitiesOptionD from './AmenitiesOptionD';
import ExploreExperience from './ExploreExperience';
import { submitZohoLead } from '../config/zohoLead';
import { openScheduleVisitModal } from './ScheduleVisitModal';
import {
  fetchHiddenKeySet,
  fetchProjectMediaItems,
  fetchProjectProgressPhotos,
} from '../config/galleryApi';
import {
  buildEffectiveProject,
  getDocumentDownloadProps,
  isPdfAsset,
} from '../utils/projectMediaHelpers';
import {
  focusFirstInvalidField,
  validateEmailAddress,
  validateMobileNumber,
  validatePersonName,
} from '../utils/formValidation';

const PROJECT_ENQUIRY_VALIDATORS = {
  name: (val) => validatePersonName(val, 'Name'),
  mobile: (val) => validateMobileNumber(val),
  email: (val) => validateEmailAddress(val, { required: false }),
};

const PROJECT_FORM_HEADING_RULES = [
  { pattern: /plot/i, heading: 'Find Your Plot' },
  { pattern: /villa/i, heading: 'Find Your Villa' },
  { pattern: /commercial/i, heading: 'Find Your Commercial Space' },
  { pattern: /apartment|residence/i, heading: 'Find Your Apartment' },
];

/** Returns the enquiry card heading matched to the project's property category. */
function getProjectFormHeading(project) {
  if (project?.enquiry?.formTitle) return project.enquiry.formTitle;
  const projectTypeSpec = project?.specs?.find((s) => s.label === 'Project Type')?.value || '';
  const descriptor = `${project?.type || ''} ${projectTypeSpec}`;
  const match = PROJECT_FORM_HEADING_RULES.find((rule) => rule.pattern.test(descriptor));
  return match ? match.heading : 'Enquire Now';
}

const PROJECT_ID_ALIASES = {
  district1: 'district-1',
};

export default function ProjectDetail({ projectId = 'sanctuary' }) {
  const resolvedProjectId = PROJECT_ID_ALIASES[projectId] || projectId;
  const project = projectsData[resolvedProjectId] || projectsData['sanctuary'];
  
  // Interactive States
  const [activeExperienceTab, setActiveExperienceTab] = useState('photos');
  const [isMuted, setIsMuted] = useState(true);
  const [progressUi, setProgressUi] = useState({ projectKey: project.id, tab: 'Photos', slide: 0 });
  const activeProgressTab = progressUi.projectKey === project.id ? progressUi.tab : 'Photos';
  const currentProgressSlide = progressUi.projectKey === project.id ? progressUi.slide : 0;
  const setActiveProgressTab = (tab) =>
    setProgressUi({ projectKey: project.id, tab, slide: 0 });
  const setCurrentProgressSlide = (updater) =>
    setProgressUi((prev) => {
      const baseTab = prev.projectKey === project.id ? prev.tab : 'Photos';
      const baseSlide = prev.projectKey === project.id ? prev.slide : 0;
      const nextSlide = typeof updater === 'function' ? updater(baseSlide) : updater;
      return { projectKey: project.id, tab: baseTab, slide: nextSlide };
    });
  const [cmsProgressPhotos, setCmsProgressPhotos] = useState([]);
  const [hiddenProgressKeys, setHiddenProgressKeys] = useState(() => new Set());
  const [cmsProjectMedia, setCmsProjectMedia] = useState([]);
  const [hiddenProjectMediaKeys, setHiddenProjectMediaKeys] = useState(() => new Set());
  const [activeSection, setActiveSection] = useState('overview');

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    message: ''
  });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [copiedBrochure, setCopiedBrochure] = useState(false);

  // Smooth scroll directly to the Experience section and open Brochure tab
  const scrollToBrochureSection = (e) => {
    e?.preventDefault();
    setActiveExperienceTab('brochure');
    const el = document.getElementById('experience');
    if (el) {
      const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 76;
      const secNavHeight = 56;
      const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - secNavHeight;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  // URL generator for sharing direct access to brochure section
  const getShareableBrochureUrl = () => {
    if (project.interactiveBrochureUrl) {
      return project.interactiveBrochureUrl;
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://northstarhomes.in';
    return `${origin}/project/${project.id}?tab=brochure`;
  };

  // Brochure share handlers
  const handleCopyBrochureLink = (e) => {
    e?.preventDefault();
    const url = getShareableBrochureUrl();
    navigator.clipboard.writeText(url);
    setCopiedBrochure(true);
    setTimeout(() => setCopiedBrochure(false), 2500);
  };

  const getWhatsAppShareUrl = () => {
    const url = getShareableBrochureUrl();
    const text = `Explore the official brochure for ${project.name}: ${url}`;
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  };

  // Auto-scroll to the Experience section when URL specifies ?tab=<id> or #brochure
  useEffect(() => {
    const validTabs = ['photos', 'videos', 'masterplan', 'floorplan', 'unitplan', 'brochure'];
    const params = new URLSearchParams(window.location.search);
    const requestedTab = (params.get('tab') || '').toLowerCase();
    const matchedTab = validTabs.includes(requestedTab)
      ? requestedTab
      : window.location.hash.includes('brochure')
        ? 'brochure'
        : '';

    if (matchedTab) {
      setActiveExperienceTab(matchedTab);
      setTimeout(() => {
        const el = document.getElementById('experience');
        if (el) {
          const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 76;
          const secNavHeight = 56;
          const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - secNavHeight;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }, 500);
    }
  }, [projectId]);

  // Fetch CMS progress photos, project media/plans, and hidden built-in keys on project change
  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'instant' });

    Promise.allSettled([
      fetchProjectProgressPhotos(project.id),
      fetchHiddenKeySet('progress'),
      fetchProjectMediaItems(project.id),
      fetchHiddenKeySet('project-media'),
    ]).then(([photosRes, hiddenProgRes, mediaRes, hiddenMediaRes]) => {
      if (!active) return;
      setCmsProgressPhotos(photosRes.status === 'fulfilled' ? photosRes.value || [] : []);
      setHiddenProgressKeys(
        hiddenProgRes.status === 'fulfilled' ? hiddenProgRes.value : new Set(),
      );
      setCmsProjectMedia(mediaRes.status === 'fulfilled' ? mediaRes.value || [] : []);
      setHiddenProjectMediaKeys(
        hiddenMediaRes.status === 'fulfilled' ? hiddenMediaRes.value : new Set(),
      );
    });

    return () => {
      active = false;
    };
  }, [projectId, project.id]);

  const effectiveProject = useMemo(
    () => buildEffectiveProject(project, cmsProjectMedia, hiddenProjectMediaKeys),
    [project, cmsProjectMedia, hiddenProjectMediaKeys],
  );

  // Scroll spy to highlight active section in secondary sub-navigation
  useEffect(() => {
    const handleScroll = () => {
      const sectionIds = ['overview', 'narrative', 'amenities', 'experience', 'location'];
      const headerEl = document.querySelector('header');
      const headerH = headerEl ? headerEl.offsetHeight : 76;
      const scrollPosition = window.pageYOffset + headerH + 120;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const id = sectionIds[i];
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPosition) {
          setActiveSection(id);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleProjectFieldChange = (fieldKey, value) => {
    setFormData((prev) => ({ ...prev, [fieldKey]: value }));
    if (fieldErrors[fieldKey] && PROJECT_ENQUIRY_VALIDATORS[fieldKey]) {
      setFieldErrors((prev) => ({
        ...prev,
        [fieldKey]: PROJECT_ENQUIRY_VALIDATORS[fieldKey](value),
      }));
    }
    if (submitError) setSubmitError('');
  };

  const handleProjectFieldBlur = (fieldKey) => {
    const validator = PROJECT_ENQUIRY_VALIDATORS[fieldKey];
    if (!validator) return;
    setFieldErrors((prev) => ({
      ...prev,
      [fieldKey]: validator(formData[fieldKey]),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const nextErrors = {};
    for (const [key, validator] of Object.entries(PROJECT_ENQUIRY_VALIDATORS)) {
      const err = validator(formData[key]);
      if (err) nextErrors[key] = err;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError('Please fix the highlighted fields before submitting.');
      focusFirstInvalidField(
        ['name', 'mobile', 'email'],
        nextErrors,
        (key) => `project-enquiry-${key}`,
      );
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await submitZohoLead({
        lastName: formData.name.trim(),
        mobile: formData.mobile.trim(),
        email: formData.email.trim(),
        message: formData.message.trim(),
        projectId: project.id,
        projectName: project.name,
        requireEmail: false,
      });

      setFormSubmitted(true);
      setFieldErrors({});
      setFormData({
        name: '',
        mobile: '',
        email: '',
        message: ''
      });
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit your enquiry right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="bg-bg text-ink font-body project-detail-page">

      {/* ─────────────────────────────────────────────────────────────
          SECTION 1: HERO SPOTLIGHT BANNER (Lodha Malabar Style)
      ───────────────────────────────────────────────────────────── */}
      <section className="spotlightBanner relative w-full h-[76vh] sm:h-[84vh] lg:h-[90vh] bg-[#07294A] overflow-hidden" id="spotlight">
        {/* Background Visual / Walkthrough Video */}
        <div className="absolute inset-0 z-0">
          {project.heroVideo ? (
            <video 
              src={project.heroVideo} 
              poster={project.heroImage}
              autoPlay 
              loop 
              muted={isMuted} 
              playsInline 
              className="w-full h-full object-cover object-center"
            />
          ) : project.heroImage ? (
            <img 
              src={project.heroImage} 
              alt={project.name} 
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-[#07294A]" />
          )}
          {/* Subtle bottom vignette gradient matching Lodha */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
        </div>

        {/* Floating Sound Toggle */}
        {project.heroVideo && (
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            aria-label={isMuted ? "Unmute video" : "Mute video"}
            className="absolute right-6 sm:right-10 bottom-6 sm:bottom-8 z-20 flex items-center gap-2 bg-black/60 hover:bg-black/85 backdrop-blur-md text-white text-[11px] uppercase tracking-wider px-4 py-2 rounded-full border border-white/20 transition-all cursor-pointer shadow-lg"
          >
            {isMuted ? (
              <>
                <svg className="w-4 h-4 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                </svg>
                <span>Sound Off</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-[#4FA3E3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
                <span>Sound On</span>
              </>
            )}
          </button>
        )}

        {/* Hero Bottom Floating Meta Badges */}
        <div className="absolute left-6 sm:left-10 lg:left-16 bottom-6 sm:bottom-8 z-20 flex flex-wrap items-center gap-3">
          <span className="bg-black/60 backdrop-blur-md text-white text-[10px] sm:text-[11px] font-medium tracking-[0.2em] uppercase px-3.5 py-1.5 rounded-full border border-white/20">
            {project.city || 'Hyderabad'}
          </span>
          <span className="bg-accent text-white text-[10px] sm:text-[11px] font-semibold tracking-widest uppercase px-3.5 py-1.5 rounded-full shadow-md">
            {project.statusBadge || project.status}
          </span>
        </div>

      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION 2: SECONDARY STICKY SUB-NAVIGATION BAR (Lodha Malabar secodaryNav)
      ───────────────────────────────────────────────────────────── */}
      <section 
        className="secodaryNav sticky z-40 bg-bg/95 backdrop-blur-md border-b border-line shadow-[0_4px_20px_rgba(7,41,74,0.04)] transition-[top] duration-300"
        style={{ top: 'var(--header-height, 76px)' }}
      >
        <div className="max-w-[1620px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-4">
            
            {/* Left: Project Wordmark / Crest */}
            <a 
              href="#spotlight" 
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-[12px] sm:text-[13px] tracking-[0.24em] uppercase font-nav font-bold text-ink hover:text-accent transition-colors shrink-0"
            >
              {project.shortName || project.name}
            </a>

            {/* Center: In-Page Sub Navigation Links with Scroll Spy */}
            <nav className="hidden md:flex items-center gap-7 lg:gap-10 overflow-x-auto py-2">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'narrative', label: 'Residences' },
                { id: 'amenities', label: 'Amenities' },
                { id: 'experience', label: 'Experience' },
                { id: 'location', label: 'Location' }
              ].map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById(item.id);
                      if (el) {
                        const headerEl = document.querySelector('header');
                        const headerH = headerEl ? headerEl.offsetHeight : 76;
                        const secNavEl = document.querySelector('.secodaryNav');
                        const secNavH = secNavEl ? secNavEl.offsetHeight : 60;
                        const top = el.getBoundingClientRect().top + window.pageYOffset - (headerH + secNavH + 16);
                        window.scrollTo({ top, behavior: 'smooth' });
                        setActiveSection(item.id);
                      }
                    }}
                    className={`text-[11px] sm:text-[12px] tracking-[0.18em] uppercase transition-all duration-200 relative py-2 font-medium cursor-pointer ${
                      isActive 
                        ? 'text-accent font-semibold' 
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {item.label}
                    
                  </a>
                );
              })}
            </nav>

            {/* Right: Quick Action CTAs */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {effectiveProject.brochureUrl && (
                <div className="hidden sm:flex items-center gap-1 bg-white/70 p-1 rounded-full border border-line shadow-xs">
                  {/* View Brochure Section */}
                  <button
                    type="button"
                    onClick={scrollToBrochureSection}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] tracking-[0.14em] uppercase font-medium text-ink hover:text-accent hover:bg-soft transition-colors cursor-pointer"
                    title="View Brochure"
                  >
                    <svg className="w-3.5 h-3.5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>Brochure</span>
                  </button>

                  {/* Share on WhatsApp */}
                  <a
                    href={getWhatsAppShareUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-7 h-7 rounded-full bg-[#25D366]/15 hover:bg-[#25D366] text-[#25D366] hover:text-white flex items-center justify-center transition-all cursor-pointer"
                    title="Share Brochure on WhatsApp"
                  >
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.53 1.771.82 2.791.82 3.181 0 5.767-2.587 5.767-5.766.001-3.182-2.585-5.766-5.767-5.766zm3.374 8.212c-.143.404-.716.741-1.004.786-.289.045-.668.064-1.921-.456-1.571-.652-2.581-2.252-2.66-2.357-.079-.105-.638-.85-.638-1.622s.404-1.15.548-1.306c.143-.156.312-.195.416-.195.104 0 .208.002.299.006.096.005.226-.037.351.267.13.315.442 1.08.481 1.159.039.078.065.17.013.273-.052.104-.078.17-.156.26-.078.092-.164.205-.234.275-.078.078-.16.162-.069.318.091.156.404.668.867 1.08 1.144 1.019 1.488.75 1.701.536.213-.213.456-.56.638-.806.182-.247.364-.207.608-.117.244.091 1.547.729 1.812.861.265.132.442.197.507.307.065.111.065.642-.078 1.046z"/>
                    </svg>
                  </a>

                  {/* Copy Link */}
                  <button
                    type="button"
                    onClick={handleCopyBrochureLink}
                    className="w-7 h-7 rounded-full bg-soft hover:bg-ink text-muted hover:text-white flex items-center justify-center transition-all cursor-pointer relative"
                    title="Copy Brochure Link"
                  >
                    {copiedBrochure ? (
                      <svg className="w-3.5 h-3.5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    )}
                  </button>
                </div>
              )}
              <a
                href="#enquire"
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById('enquire');
                  if (el) {
                    const top = el.getBoundingClientRect().top + window.pageYOffset - 100;
                    window.scrollTo({ top, behavior: 'smooth' });
                  }
                }}
                className="px-5 py-2 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[11px] tracking-[0.16em] uppercase font-medium shadow-sm transition-all duration-300"
              >
                Enquire Now
              </a>
            </div>

          </div>
        </div>
      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION 3: LODHA OUR STORY & ALTERNATING CHAPTER GRID (ourStorySec)
      ───────────────────────────────────────────────────────────── */}
      <section className="ourStorySec py-16 sm:py-20 lg:py-28 bg-bg border-b border-line" id="overview">
        <div className="max-w-[1620px] mx-auto px-4 sm:px-8 lg:px-12">
          
          {/* Part A: Lead Editorial Crest & Statement (Lodha ourStorySec Header) */}
          <div className="text-center max-w-4xl mx-auto mb-14 sm:mb-16">
            
            

            {/* Project Brand Logo / Monogram */}
            {project.logo ? (
              <div className="mb-6 sm:mb-8 flex justify-center">
                <img 
                  src={project.logo} 
                  alt={project.name} 
                  className="h-24 sm:h-32 lg:h-36 w-auto max-w-[300px] sm:max-w-[400px] object-contain contrast-[1.08] saturate-[1.08] drop-shadow-[0_2px_8px_rgba(7,41,74,0.12)]"
                />
              </div>
            ) : (
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-soft border border-line text-accent mb-6 shadow-sm">
                <span className="font-nav font-medium text-[20px] tracking-widest">
                  {(project.shortName || project.name).charAt(0)}
                </span>
              </div>
            )}

            {/* Statement Heading in Montserrat Regular */}
            <h1 className="text-[34px] sm:text-[46px] lg:text-[54px] font-body font-normal text-ink leading-[1.16] tracking-tight mb-6">
              {project.headerTitle || project.tagline || project.name}
            </h1>

            
          </div>

          {/* Part B: Lodha-Style Minimalist Architectural Specs Strip */}
          <div className="bg-[#EEF5FB] rounded-xl border border-line/80 p-6 sm:p-8 lg:p-10 mb-20 lg:mb-28 shadow-[0_6px_24px_rgba(7,41,74,0.03)]">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 sm:gap-8 divide-y md:divide-y-0 md:divide-x divide-line/70">
              <div className="flex flex-col pt-4 md:pt-0 md:px-4 first:pl-0">
                <span className="text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-accent font-body font-semibold mb-2">
                  Project Typology
                </span>
                <span className="text-[17px] sm:text-[20px] font-body font-normal text-ink leading-snug">
                  {project.type || 'Luxury Residences'}
                </span>
              </div>

              <div className="flex flex-col pt-4 md:pt-0 md:px-4">
                <span className="text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-accent font-body font-semibold mb-2">
                  Configurations
                </span>
                <span className="text-[17px] sm:text-[20px] font-body font-normal text-ink leading-snug">
                  {project.specs?.find(s => s.label.toLowerCase().includes('config') || s.label.toLowerCase().includes('size') || s.label.toLowerCase().includes('plot'))?.value || 'Spacious 3 & 4 BHK'}
                </span>
              </div>

              <div className="flex flex-col pt-4 md:pt-0 md:px-4">
                <span className="text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-accent font-body font-semibold mb-2">
                  Status / Possession
                </span>
                <span className="text-[17px] sm:text-[20px] font-body font-normal text-ink leading-snug">
                  {project.statusBadge || project.status || 'Ready for Living'}
                </span>
              </div>

              <div className="flex flex-col pt-4 md:pt-0 md:px-4">
                <span className="text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-accent font-body font-semibold mb-2">
                  Location
                </span>
                <span className="text-[17px] sm:text-[20px] font-body font-normal text-ink leading-snug">
                  {project.location?.split(',')[0] || project.city}
                </span>
              </div>

              <div className="flex flex-col pt-4 md:pt-0 md:px-4 col-span-2 md:col-span-4 lg:col-span-1">
                <span className="text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-accent font-body font-semibold mb-2">
                  RERA Registration
                </span>
                <span className="text-[16px] sm:text-[18px] font-mono font-medium text-ink leading-snug">
                  {project.rera || 'TS RERA Registered'}
                </span>
              </div>
            </div>

            {(project.permitNo || project.reraLink) && (
              <div className="mt-7 pt-6 border-t border-line/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <span className="block text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-accent font-body font-semibold mb-1.5">
                    RERA Number ({project.reraAuthority || 'RERA'})
                  </span>
                  <span className="block text-[15px] sm:text-[16px] font-mono font-medium text-ink">
                    {project.rera}
                  </span>
                </div>

                {project.permitNo && (
                  <div>
                    <span className="block text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-accent font-body font-semibold mb-1.5">
                      {project.permitLabel || 'Building Permit No.'}
                    </span>
                    <span className="block text-[15px] sm:text-[16px] font-mono font-medium text-ink break-words">
                      {project.permitNo}
                    </span>
                    {project.permitDate && (
                      <span className="block text-[12.5px] font-body text-muted mt-1">
                        {project.permitDateLabel || 'Permit Date'}: {project.permitDate}
                      </span>
                    )}
                  </div>
                )}

                {project.reraLink && (
                  <div>
                    <span className="block text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-accent font-body font-semibold mb-1.5">
                      RERA Website
                    </span>
                    <a
                      href={project.reraLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[14.5px] sm:text-[15.5px] font-body font-medium text-[#0B6FB5] hover:text-ink underline underline-offset-4 transition-colors"
                    >
                      <span>{project.reraWebsiteLabel || 'rera.telangana.gov.in'}</span>
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Part C: Lodha Alternating Story Grid (textImgGrid evenRow) */}
          <div className="space-y-24 sm:space-y-32 lg:space-y-40" id="narrative">
            {project.narrative?.map((item, idx) => {
              const isEven = idx % 2 === 0;
              const paragraphs = item.paragraphs || (item.description ? [item.description] : []);

              return (
                <div 
                  key={idx}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 xl:gap-20 items-center"
                >
                  {/* Image Column — Lodha rectangular clean visual frame */}
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.98, y: 30 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className={`order-1 lg:col-span-7 ${isEven ? 'lg:order-1' : 'lg:order-2'}`}
                  >
                    <div className="relative rounded-md overflow-hidden bg-[#EEF5FB] border border-line/60 shadow-[0_12px_40px_rgba(7,41,74,0.06)] group">
                      <div className="relative aspect-[16/10] sm:aspect-[16/10] overflow-hidden">
                        <img 
                          src={item.image || project.heroImage} 
                          alt={item.headline}
                          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  </motion.div>

                  {/* Text Column — Lodha Editorial Story Copy */}
                  <motion.div 
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
                    className={`order-2 lg:col-span-5 ${isEven ? 'lg:order-2' : 'lg:order-1'} flex flex-col justify-center`}
                  >
                    {/* Eyebrow Tag */}
                    {item.tag && (
                      <span className="text-[13px] sm:text-[14px] tracking-[0.24em] uppercase text-accent font-body font-semibold mb-3">
                        {item.tag}
                      </span>
                    )}

                    {/* Headline in Montserrat Regular */}
                    <h2 className="text-[30px] sm:text-[38px] lg:text-[44px] font-body font-normal text-ink leading-[1.2] tracking-tight mb-5">
                      {item.headline}
                    </h2>

                    {/* Description Paragraphs in Montserrat Regular */}
                    <div className="space-y-4 text-[15px] sm:text-[16px] text-[#555] font-body font-light leading-[1.85] max-w-[500px]">
                      {paragraphs.map((p, pIdx) => (
                        <p key={pIdx}>
                          {p}
                        </p>
                      ))}
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>

        </div>
      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION 4: LIFESTYLE FEATURES & AMENITIES
      ───────────────────────────────────────────────────────────── */}
      <AmenitiesOptionD project={project} />

      {/* ─────────────────────────────────────────────────────────────
          SECTION 5: EXPLORE THE EXPERIENCE (Visual-First Slider)
      ───────────────────────────────────────────────────────────── */}
      <ExploreExperience
        project={effectiveProject}
        activeTab={activeExperienceTab}
        onTabChange={setActiveExperienceTab}
      />

      {/* ─────────────────────────────────────────────────────────────
          SECTION 7: CONSTRUCTION PROGRESS
      ───────────────────────────────────────────────────────────── */}
      {(() => {
        const mappedCmsPhotos = cmsProgressPhotos.map((item) => ({
          ...item,
          title: item.caption || `${project.name} Site Update`,
          stage: item.date || 'Recent Update',
          desc: item.caption || `Latest site progress update for ${project.name}.`,
        }));
        const baseProgress = project.constructionProgress;
        if (!baseProgress && mappedCmsPhotos.length === 0) return null;

        const visibleBuiltInPhotos = (baseProgress?.photos || []).filter(
          (item) => !hiddenProgressKeys.has(`${project.id}::${item.id}`),
        );
        const combinedPhotos = [...mappedCmsPhotos, ...visibleBuiltInPhotos];
        const combinedVideos = baseProgress?.videos || [];
        if (combinedPhotos.length === 0 && combinedVideos.length === 0) return null;

        const rawTabs = baseProgress?.mediaTabs || ['Photos'];
        const mediaTabs = rawTabs.filter((tab) =>
          tab === 'Videos' ? combinedVideos.length > 0 : combinedPhotos.length > 0,
        );
        const resolvedTabs = mediaTabs.length
          ? mediaTabs
          : combinedPhotos.length > 0
            ? ['Photos']
            : ['Videos'];
        const effectiveProgressTab = resolvedTabs.includes(activeProgressTab)
          ? activeProgressTab
          : resolvedTabs[0];

        const constructionSection = {
          eyebrow: baseProgress?.eyebrow || 'Construction Progress',
          title: baseProgress?.title || `Watch ${project.name} Take Shape`,
          subtitle:
            baseProgress?.subtitle ||
            `Follow the latest construction updates and site photographs from ${project.name}.`,
          mediaTabs: resolvedTabs,
          photos: combinedPhotos,
          videos: combinedVideos,
        };
        const activeItems =
          effectiveProgressTab === 'Videos' ? constructionSection.videos : constructionSection.photos;
        const safeSlideIndex = activeItems.length
          ? Math.min(currentProgressSlide, activeItems.length - 1)
          : 0;

        return (
        <section className="py-20 lg:py-28 bg-[#EEF5FB] border-b border-line" id="construction">
          <div className="max-w-[1620px] mx-auto px-4 sm:px-8 lg:px-12">
            
            <div className="flex flex-wrap justify-between items-end gap-6 mb-14">
              <div>
                <p className="text-[12px] sm:text-[13px] tracking-[0.24em] uppercase text-accent font-body font-semibold mb-2">
                  {constructionSection.eyebrow}
                </p>
                <h2 className="text-[34px] sm:text-[42px] lg:text-[48px] font-body font-normal text-ink leading-tight">
                  {constructionSection.title}
                </h2>
              </div>
              <p className="text-muted font-light text-[15px] max-w-[460px] leading-relaxed">
                {constructionSection.subtitle}
              </p>
            </div>

            {/* Media Selector Tabs: Photos & Videos */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-line shadow-sm">
                {constructionSection.mediaTabs.map((tab, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveProgressTab(tab);
                      setCurrentProgressSlide(0);
                    }}
                    className={`px-6 py-2 rounded-lg text-[12px] tracking-[0.16em] uppercase font-body font-medium transition-all duration-300 cursor-pointer ${
                      effectiveProgressTab === tab
                        ? 'bg-accent text-white font-semibold shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Slide Counter and Navigation for Desktop */}
              {(() => {
                const items = activeItems;
                if (!items.length) return null;
                return (
                  <div className="flex items-center gap-3">
                    <span className="text-[13px] font-mono tracking-wider text-muted font-medium">
                      {String(safeSlideIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setCurrentProgressSlide((prev) => (prev <= 0 ? items.length - 1 : prev - 1))}
                        aria-label="Previous slide"
                        className="w-10 h-10 rounded-full border border-line bg-white hover:bg-[#EEF5FB] text-ink flex items-center justify-center transition-colors cursor-pointer shadow-sm hover:border-accent"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => setCurrentProgressSlide((prev) => (prev >= items.length - 1 ? 0 : prev + 1))}
                        aria-label="Next slide"
                        className="w-10 h-10 rounded-full border border-line bg-white hover:bg-[#EEF5FB] text-ink flex items-center justify-center transition-colors cursor-pointer shadow-sm hover:border-accent"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Split Media Viewer with Right-side Scroller */}
            {(() => {
              const items = activeItems;
              if (!items.length) return null;
              const activeItem = items[safeSlideIndex] || items[0];

              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  
                  {/* Left Section: Featured Large Active Viewer */}
                  <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
                    <div className="relative rounded-2xl overflow-hidden shadow-lg border border-line bg-[#041628]">
                      {effectiveProgressTab === 'Photos' ? (
                        <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full">
                          <img
                            src={activeItem.image}
                            alt={activeItem.caption || activeItem.title || ''}
                            className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                          />

                          {(activeItem.isCms && (activeItem.caption || activeItem.date)) && (
                            <div className="absolute bottom-4 left-4 max-w-[65%] rounded-xl bg-black/65 backdrop-blur-md border border-white/15 px-3.5 py-2 text-white">
                              {activeItem.date && (
                                <p className="text-[10px] tracking-[0.16em] uppercase text-sky-200 font-semibold">
                                  {activeItem.date}
                                </p>
                              )}
                              {activeItem.caption && (
                                <p className="text-[12px] sm:text-[13px] font-medium leading-snug line-clamp-2">
                                  {activeItem.caption}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Subtle arrow navigation overlay on image */}
                          <div className="absolute bottom-4 right-4 flex items-center gap-2">
                            <button
                              onClick={() => setCurrentProgressSlide((prev) => (prev <= 0 ? items.length - 1 : prev - 1))}
                              aria-label="Previous photo"
                              className="w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all cursor-pointer shadow-md"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                              </svg>
                            </button>
                            <span className="text-[12px] font-mono tracking-wider text-white/90 bg-black/60 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/20">
                              {String(safeSlideIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                            </span>
                            <button
                              onClick={() => setCurrentProgressSlide((prev) => (prev >= items.length - 1 ? 0 : prev + 1))}
                              aria-label="Next photo"
                              className="w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all cursor-pointer shadow-md"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 sm:p-4 bg-[#041628]">
                          <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden shadow-2xl bg-black">
                            <video
                              key={activeItem.video + activeItem.id}
                              src={activeItem.video}
                              poster={activeItem.poster}
                              controls
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Section: Scrollable Thumbnails */}
                  <div className="lg:col-span-5 xl:col-span-4 flex flex-col rounded-2xl bg-white border border-line shadow-sm p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
                      <span className="text-[12px] tracking-[0.16em] uppercase font-semibold text-ink font-nav">
                        {effectiveProgressTab === 'Photos' ? 'All Photos' : 'All Videos'}
                      </span>
                      <span className="text-[12px] font-mono text-muted">
                        {items.length} {effectiveProgressTab === 'Photos' ? 'Photos' : 'Videos'}
                      </span>
                    </div>

                    {/* Smooth Scroller for Thumbnails */}
                    <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 overflow-y-auto max-h-[460px] sm:max-h-[500px] pr-1.5 thin-scrollbar">
                      {items.map((item, idx) => {
                        const isSelected = safeSlideIndex === idx;
                        const thumb = item.image || item.poster;

                        return (
                          <button
                            key={item.id || idx}
                            onClick={() => setCurrentProgressSlide(idx)}
                            className={`relative aspect-[16/10] w-full rounded-xl overflow-hidden border-2 transition-all cursor-pointer group ${
                              isSelected
                                ? 'border-accent ring-2 ring-accent/30 shadow-md scale-[0.99]'
                                : 'border-line hover:border-accent/60 opacity-80 hover:opacity-100'
                            }`}
                          >
                            {thumb && (
                              <img
                                src={thumb}
                                alt=""
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            )}
                            {effectiveProgressTab === 'Videos' && (
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                <div className="w-9 h-9 rounded-full bg-white/90 text-accent flex items-center justify-center shadow-lg">
                                  <svg className="w-4 h-4 fill-current ml-0.5" viewBox="0 0 24 24">
                                    <path d="M8 5v14l11-7z" />
                                  </svg>
                                </div>
                              </div>
                            )}
                            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm text-white text-[11px] font-mono">
                              {String(idx + 1).padStart(2, '0')}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </div>
              );
            })()}

          </div>
        </section>
        );
      })()}

      {/* ─────────────────────────────────────────────────────────────
          SECTION 8: LOCATION & CONNECTIVITY (Clean Unified White Card Layout)
      ───────────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-28 bg-[#EEF5FB] border-b border-line relative" id="location">
        {/* Anchor for neighbourhood link */}
        <div id="neighbourhood" className="absolute -top-24" />

        <div className="max-w-[1620px] mx-auto px-4 sm:px-8 lg:px-12">
          
          {/* Section Header: Clean, Left-Aligned Location Heading */}
          <div className="mb-8 lg:mb-10">
            <h2 className="text-[36px] sm:text-[44px] lg:text-[48px] font-body font-normal text-[#07294A] leading-tight">
              Location
            </h2>
          </div>

          {/* Unified Crisp White Card Container */}
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-line bg-white shadow-sm">
            
            {/* Left Column: Address + Key Transport */}
            <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-line bg-white">
              <div>
                {/* Address Section */}
                <div className="mb-8">
                  <h3 className="text-[24px] sm:text-[28px] font-body font-normal text-[#07294A] mb-3">
                    Address
                  </h3>
                  <p className="text-[#07294A] font-medium text-[16px] mb-1">
                    {project.locationDetails?.addressTitle || project.name}
                  </p>
                  <div className="text-[#4F6378] text-[15px] sm:text-[16px] font-body font-light leading-relaxed">
                    {project.locationDetails?.addressLines ? (
                      project.locationDetails.addressLines.map((line, idx) => (
                        <p key={idx}>{line}</p>
                      ))
                    ) : (
                      <p>{project.location}</p>
                    )}
                  </div>
                </div>

                {/* Subtle Divider */}
                <div className="border-t border-line my-7 sm:my-8" />

                {/* Key Transport / Connectivity */}
                <div>
                  <h3 className="text-[24px] sm:text-[28px] font-body font-normal text-[#07294A] mb-5 sm:mb-6">
                    Key transport
                  </h3>

                  {/* Landmarks Connectivity List */}
                  <div className="flex flex-col divide-y divide-line/60">
                    {project.neighbourhood?.landmarks?.map((landmark, idx) => {
                      const displayName = landmark.name.includes('(')
                        ? landmark.name.split(' (')[0]
                        : landmark.name;

                      return (
                        <div 
                          key={idx} 
                          className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0 text-[14px] sm:text-[15px]"
                        >
                          <div className="flex items-center gap-3 min-w-0 pr-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0B6FB5] shrink-0" />
                            <span className="font-body text-[#1A202C] font-normal leading-snug">
                              {displayName}
                            </span>
                          </div>
                          <span className="font-body text-[#4F6378] font-normal text-[13px] sm:text-[14px] whitespace-nowrap shrink-0 text-right">
                            {landmark.distance ? landmark.distance : ''}{landmark.time ? ' · ' + landmark.time : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Get Directions Link */}
              {project.locationDetails?.googleMapLink && (
                <div className="mt-8 pt-6 border-t border-line">
                  <a
                    href={project.locationDetails.googleMapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[12px] tracking-[0.16em] uppercase font-semibold text-[#0B6FB5] hover:text-[#07294A] transition-colors"
                  >
                    <span>Get Directions on Google Maps</span>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </a>
                </div>
              )}
            </div>

            {/* Right Column: Embedded Google Map (Takes ~60% width of card so NOT thin!) */}
            <div className="lg:col-span-7 relative min-h-[480px] sm:min-h-[520px] lg:min-h-[580px] bg-white">
              {/* Floating "Open in Maps" Overlay Button */}
              {project.locationDetails?.googleMapLink && (
                <a
                  href={project.locationDetails.googleMapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute top-4 left-4 z-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/95 hover:bg-white text-ink text-[12px] font-semibold tracking-wide shadow-md border border-line backdrop-blur-sm transition-all hover:shadow-lg"
                >
                  <span className="text-[#0B6FB5]">Open in Maps</span>
                  <svg className="w-3.5 h-3.5 text-[#0B6FB5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              )}

              <iframe
                title={`${project.name} Location Map`}
                src={project.locationDetails?.embedMapUrl || "https://maps.google.com/maps?q=17.1587666,78.4787074&hl=en&z=14&output=embed"}
                className="w-full h-full min-h-[480px] sm:min-h-[520px] lg:min-h-[580px] border-0"
                loading="lazy"
                allowFullScreen
              />
            </div>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 10: START YOUR ENQUIRY
      ───────────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-28 bg-[#07294A] text-white relative overflow-hidden" id="enquire">
        <div className="max-w-[1620px] mx-auto px-4 sm:px-8 lg:px-12 relative z-10">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            
            {/* Left: Client Narrative & Quick CTAs */}
            <div className="lg:col-span-5">
              <p className="text-[12px] sm:text-[13px] tracking-[0.24em] uppercase text-[#4FA3E3] font-body font-semibold mb-3">
                {project.enquiry?.eyebrow || 'Start Your Enquiry'}
              </p>
              <h2 className="text-[36px] sm:text-[46px] lg:text-[54px] font-body font-normal leading-[1.12] mb-6 text-white !text-white">
                {project.enquiry?.title || 'Find Your Own Sanctuary'}
              </h2>
              <p className="text-[16px] text-white/80 font-body font-light leading-[1.8] mb-10 max-w-[460px]">
                {project.enquiry?.subtitle}
              </p>

              {/* Action Buttons: Call Us, Download Brochure, Schedule Site Visit */}
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => openScheduleVisitModal({ projectId: project.id, projectName: project.name })}
                  className="w-full flex items-center gap-4 p-4 rounded-xl bg-accent/20 border border-accent/40 hover:bg-accent/30 transition-colors text-left cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-[11px] tracking-wider uppercase text-white/70">Guided Tour</p>
                    <p className="text-[16px] font-medium text-white">Schedule Site Visit</p>
                  </div>
                </button>

                <a 
                  href="tel:+918657553355" 
                  className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-[11px] tracking-wider uppercase text-white/60">Direct Enquiry Line</p>
                    <p className="text-[16px] font-medium text-white">+91 86575 53355</p>
                  </div>
                </a>

                {effectiveProject.brochureUrl && (() => {
                  const primaryBrochure = effectiveProject.brochureItems?.[0] || {
                    label: `${project.shortName || project.name} Brochure`,
                    url: effectiveProject.brochureUrl,
                    isPdf: isPdfAsset(effectiveProject.brochureUrl),
                    isExternal: false,
                  };
                  const downloadProps = getDocumentDownloadProps(
                    primaryBrochure.url,
                    primaryBrochure.label,
                    primaryBrochure.isExternal,
                    primaryBrochure.isPdf
                  );

                  return (
                    <div className="p-4 sm:p-5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-3.5">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-white shrink-0">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] tracking-wider uppercase text-white/60">Project Brochure</p>
                            <p className="text-[15px] sm:text-[16px] font-medium text-white leading-snug">
                              {primaryBrochure.label || `${project.shortName || project.name} Brochure`}
                            </p>
                          </div>
                        </div>
                        
                        {/* View & Download Buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                          {effectiveProject.interactiveBrochureUrl ? (
                            <>
                              <a
                                href={effectiveProject.interactiveBrochureUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3.5 py-2 rounded-lg bg-accent hover:bg-accent/90 text-white text-[12px] font-medium transition-all shrink-0 cursor-pointer flex items-center gap-1.5 shadow-sm"
                                title="Open Interactive Brochure"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span>View</span>
                              </a>
                              <a
                                href={effectiveProject.interactiveBrochureUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-2 rounded-lg bg-white/15 hover:bg-white text-white hover:text-ink text-[12px] font-medium transition-all shrink-0 cursor-pointer"
                                title="Register to View & Download Brochure"
                              >
                                Download
                              </a>
                            </>
                          ) : (
                            <>
                              <button 
                                type="button"
                                onClick={scrollToBrochureSection}
                                className="px-3.5 py-2 rounded-lg bg-accent hover:bg-accent/90 text-white text-[12px] font-medium transition-all shrink-0 cursor-pointer flex items-center gap-1.5 shadow-sm"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span>View</span>
                              </button>
                              <a
                                href={downloadProps.href}
                                download={downloadProps.download}
                                target={downloadProps.target}
                                rel={downloadProps.rel}
                                className="px-3 py-2 rounded-lg bg-white/15 hover:bg-white text-white hover:text-ink text-[12px] font-medium transition-all shrink-0 cursor-pointer"
                                title={downloadProps.isOpenOnly ? 'Open Brochure' : 'Download Brochure'}
                              >
                                {downloadProps.isOpenOnly ? 'Open' : 'Download'}
                              </a>
                            </>
                          )}
                        </div>
                      </div>

                    {/* Share Action Row: WhatsApp & Copy Link */}
                    <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-white/65 font-normal">Share without downloading:</span>
                      <div className="flex items-center gap-2">
                        <a
                          href={getWhatsAppShareUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#25D366]/20 hover:bg-[#25D366] text-[#25D366] hover:text-white text-[11px] font-medium transition-all"
                          title="Share on WhatsApp"
                        >
                          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                            <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.53 1.771.82 2.791.82 3.181 0 5.767-2.587 5.767-5.766.001-3.182-2.585-5.766-5.767-5.766zm3.374 8.212c-.143.404-.716.741-1.004.786-.289.045-.668.064-1.921-.456-1.571-.652-2.581-2.252-2.66-2.357-.079-.105-.638-.85-.638-1.622s.404-1.15.548-1.306c.143-.156.312-.195.416-.195.104 0 .208.002.299.006.096.005.226-.037.351.267.13.315.442 1.08.481 1.159.039.078.065.17.013.273-.052.104-.078.17-.156.26-.078.092-.164.205-.234.275-.078.078-.16.162-.069.318.091.156.404.668.867 1.08 1.144 1.019 1.488.75 1.701.536.213-.213.456-.56.638-.806.182-.247.364-.207.608-.117.244.091 1.547.729 1.812.861.265.132.442.197.507.307.065.111.065.642-.078 1.046z"/>
                          </svg>
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={handleCopyBrochureLink}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition-all cursor-pointer"
                          title="Copy brochure link to clipboard"
                        >
                          {copiedBrochure ? (
                            <>
                              <svg className="w-3.5 h-3.5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                              </svg>
                              <span className="text-green-400 font-semibold">Copied!</span>
                            </>
                          ) : (
                            <>
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                              </svg>
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })()}

                <a 
                  href={siteConfig.whatsappUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-[#25D366] flex items-center justify-center text-white">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.53 1.771.82 2.791.82 3.181 0 5.767-2.587 5.767-5.766.001-3.182-2.585-5.766-5.767-5.766zm3.374 8.212c-.143.404-.716.741-1.004.786-.289.045-.668.064-1.921-.456-1.571-.652-2.581-2.252-2.66-2.357-.079-.105-.638-.85-.638-1.622s.404-1.15.548-1.306c.143-.156.312-.195.416-.195.104 0 .208.002.299.006.096.005.226-.037.351.267.13.315.442 1.08.481 1.159.039.078.065.17.013.273-.052.104-.078.17-.156.26-.078.092-.164.205-.234.275-.078.078-.16.162-.069.318.091.156.404.668.867 1.08 1.144 1.019 1.488.75 1.701.536.213-.213.456-.56.638-.806.182-.247.364-.207.608-.117.244.091 1.547.729 1.812.861.265.132.442.197.507.307.065.111.065.642-.078 1.046z"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-[11px] tracking-wider uppercase text-white/60">WhatsApp Concierge</p>
                    <p className="text-[16px] font-medium text-white">Chat with Team</p>
                  </div>
                </a>

                {(project.permitNo || project.reraLink) && (
                  <div className="p-4 sm:p-5 rounded-xl bg-white/5 border border-white/10 space-y-2 text-[13px] font-body">
                    <p className="text-[11px] tracking-[0.18em] uppercase text-[#4FA3E3] font-semibold">
                      Statutory Disclosures
                    </p>
                    {project.rera && (
                      <p className="text-white/80">
                        <span className="text-white/55">RERA No. ({project.reraAuthority || 'RERA'}): </span>
                        <span className="font-mono text-white font-medium">{project.rera}</span>
                      </p>
                    )}
                    {project.permitNo && (
                      <p className="text-white/80 break-words">
                        <span className="text-white/55">{project.permitLabel || 'Building Permit No.'}: </span>
                        <span className="font-mono text-white">{project.permitNo}</span>
                        {project.permitDate && (
                          <span className="block text-[12px] text-white/60 mt-0.5">
                            {project.permitDateLabel || 'Permit Date'}: {project.permitDate}
                          </span>
                        )}
                      </p>
                    )}
                    {project.reraLink && (
                      <p className="text-white/80">
                        <span className="text-white/55">RERA Website: </span>
                        <a
                          href={project.reraLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#7CC4FA] hover:text-white underline underline-offset-2 font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <span>{project.reraWebsiteLabel || 'rera.telangana.gov.in'}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Sleek Compact Enquiry Form */}
            <div className="lg:col-span-7">
              <div className="bg-white text-ink p-6 sm:p-7 rounded-2xl shadow-xl border border-line">
                <h3 className="text-[22px] font-body font-normal text-ink mb-1">
                  {getProjectFormHeading(project)}
                </h3>
                <p className="text-[13px] text-muted font-body font-light mb-5">
                  Share your requirements and our team will get in touch with availability and pricing.
                </p>

                {formSubmitted ? (
                  <div className="p-6 bg-[#EEF5FB] border border-accent/30 rounded-xl text-center">
                    <svg className="w-10 h-10 text-accent mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h4 className="text-[20px] font-body font-normal text-ink mb-1">Enquiry Received</h4>
                    <p className="text-[13px] text-muted font-body mb-4">
                      Thank you for your interest in <strong>{project.name}</strong>. Our senior advisors will contact you shortly with the master layout and pricing details.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSubmitted(false);
                        setSubmitError('');
                      }}
                      className="text-[12px] tracking-[0.14em] uppercase font-semibold text-accent hover:text-ink transition-colors cursor-pointer"
                    >
                      Submit Another Enquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-4">

                    {/* Name */}
                    <div>
                      <label htmlFor="project-enquiry-name" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1.5">
                        Name *
                      </label>
                      <input
                        id="project-enquiry-name"
                        type="text"
                        required
                        aria-invalid={Boolean(fieldErrors.name)}
                        autoComplete="name"
                        placeholder="Your name"
                        value={formData.name}
                        onChange={(e) => handleProjectFieldChange('name', e.target.value)}
                        onBlur={() => handleProjectFieldBlur('name')}
                        className={`w-full px-3.5 py-2.5 rounded-lg border bg-soft text-ink text-[14px] focus:outline-none transition-colors ${
                          fieldErrors.name ? 'border-red-500 focus:border-red-500' : 'border-line focus:border-accent'
                        }`}
                      />
                      {fieldErrors.name && (
                        <p className="mt-1 text-[11.5px] text-red-600 font-medium" role="alert">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>

                    {/* Mobile */}
                    <div>
                      <label htmlFor="project-enquiry-mobile" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1.5">
                        Mobile *
                      </label>
                      <input
                        id="project-enquiry-mobile"
                        type="tel"
                        inputMode="tel"
                        required
                        aria-invalid={Boolean(fieldErrors.mobile)}
                        autoComplete="tel"
                        placeholder="Your mobile number"
                        value={formData.mobile}
                        onChange={(e) => handleProjectFieldChange('mobile', e.target.value)}
                        onBlur={() => handleProjectFieldBlur('mobile')}
                        className={`w-full px-3.5 py-2.5 rounded-lg border bg-soft text-ink text-[14px] focus:outline-none transition-colors ${
                          fieldErrors.mobile ? 'border-red-500 focus:border-red-500' : 'border-line focus:border-accent'
                        }`}
                      />
                      {fieldErrors.mobile && (
                        <p className="mt-1 text-[11.5px] text-red-600 font-medium" role="alert">
                          {fieldErrors.mobile}
                        </p>
                      )}
                    </div>

                    {/* Email */}
                    <div>
                      <label htmlFor="project-enquiry-email" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1.5">
                        Email (Optional)
                      </label>
                      <input
                        id="project-enquiry-email"
                        type="email"
                        aria-invalid={Boolean(fieldErrors.email)}
                        autoComplete="email"
                        placeholder="your@email.com"
                        value={formData.email}
                        onChange={(e) => handleProjectFieldChange('email', e.target.value)}
                        onBlur={() => handleProjectFieldBlur('email')}
                        className={`w-full px-3.5 py-2.5 rounded-lg border bg-soft text-ink text-[14px] focus:outline-none transition-colors ${
                          fieldErrors.email ? 'border-red-500 focus:border-red-500' : 'border-line focus:border-accent'
                        }`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-[11.5px] text-red-600 font-medium" role="alert">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    {/* Message */}
                    <div>
                      <label htmlFor="project-enquiry-message" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1.5">
                        Message
                      </label>
                      <textarea
                        id="project-enquiry-message"
                        rows="3"
                        placeholder="How can we help you?"
                        value={formData.message}
                        onChange={(e) => setFormData({...formData, message: e.target.value})}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-soft text-ink text-[13.5px] focus:outline-none focus:border-accent transition-colors resize-none"
                      />
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] font-body"
                      >
                        {submitError}
                      </div>
                    )}

                    {/* Submit CTA */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3 rounded-lg bg-accent text-white font-semibold text-[12.5px] tracking-[0.16em] uppercase hover:bg-accent/90 transition-all shadow-md cursor-pointer transform hover:-translate-y-0.5 disabled:opacity-60 disabled:transform-none"
                    >
                      {isSubmitting ? 'Submitting...' : 'Enquire Now'}
                    </button>
                  </form>
                )}
              </div>
            </div>

          </div>

        </div>
      </section>

    </main>
  );
}