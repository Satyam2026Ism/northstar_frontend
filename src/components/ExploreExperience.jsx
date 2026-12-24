'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { scrollToSectionById } from '../utils/hashNavigation';
import {
  getDefaultProjectPhotoSlides,
  getDocumentDownloadProps,
  isPdfAsset,
} from '../utils/projectMediaHelpers';

function PlanDocumentViewer({
  items = [],
  selectedIndex = 0,
  onSelectIndex,
  titlePrefix = '',
  defaultTitle = 'Document',
  darkBar = false,
  downloadLabel = 'Download',
  iframeHeightClass = 'w-full h-[70vh] sm:h-[82vh]',
  externalButtonLabel = 'Open Document',
}) {
  if (!items.length) return null;
  const safeIndex = Math.min(selectedIndex, items.length - 1);
  const activeItem = items[safeIndex] || items[0];
  const isPdf = Boolean(activeItem.isPdf || isPdfAsset(activeItem.url));

  if (activeItem.isExternal && !isPdf) {
    return (
      <div className="w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] mx-auto aspect-[16/9] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative bg-white border border-line p-6 sm:p-10 flex flex-col items-center justify-center text-center">
        {items.length > 1 && (
          <div className="mb-6 flex flex-wrap justify-center gap-2">
            {items.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectIndex(idx)}
                className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                  safeIndex === idx
                    ? 'bg-[#07294A] text-white shadow-xs'
                    : 'bg-white text-[#07294A] border border-line hover:border-accent hover:text-accent'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        <h3 className="text-[24px] sm:text-[32px] font-body font-normal text-[#07294A] mb-3">
          {activeItem.label || defaultTitle}
        </h3>
        <a
          href={activeItem.url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-7 py-3 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-md transition-all inline-flex items-center gap-2"
        >
          <span>{externalButtonLabel}</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      </div>
    );
  }

  return (
    <div
      className={`w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] mx-auto rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative border border-line flex flex-col ${
        isPdf || darkBar ? 'bg-[#323639]' : 'bg-white'
      }`}
    >
      {/* Top Action Bar */}
      <div
        className={`${
          isPdf || darkBar ? 'bg-[#202124]' : 'bg-[#07294A]'
        } px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between border-b border-white/10 shrink-0 gap-3`}
      >
        <div className="flex items-center gap-2 sm:gap-3 text-white min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${isPdf ? 'bg-emerald-400' : 'bg-[#3898E2]'}`} />
          <span className="text-[12px] sm:text-[13px] font-medium tracking-wide truncate">
            {titlePrefix ? `${titlePrefix} — ` : ''}
            {activeItem.label || defaultTitle}
            {items.length > 1 ? ` (${safeIndex + 1}/${items.length})` : ''}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={activeItem.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] sm:text-[12px] font-medium transition-all"
            title="Open Full Size"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            <span className="hidden sm:inline">Full Size</span>
          </a>
          {(() => {
            const downloadProps = getDocumentDownloadProps(
              activeItem.url,
              activeItem.label || defaultTitle,
              activeItem.isExternal,
              isPdf
            );
            return (
              <a
                href={downloadProps.href}
                download={downloadProps.download}
                target={downloadProps.target}
                rel={downloadProps.rel}
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg bg-accent hover:bg-accent/90 text-white text-[11px] sm:text-[12px] font-semibold tracking-wider uppercase transition-all shadow-sm"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>{downloadProps.isOpenOnly ? externalButtonLabel : downloadLabel}</span>
              </a>
            );
          })()}
        </div>
      </div>

      {/* Selector Pills when multiple documents/plans exist */}
      {items.length > 1 && (
        <div className="bg-[#F8F6F2] px-4 sm:px-6 py-2.5 border-b border-line flex items-center gap-2 overflow-x-auto no-scrollbar">
          {items.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectIndex(idx)}
              className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                safeIndex === idx
                  ? 'bg-[#07294A] text-white shadow-xs'
                  : 'bg-white text-[#07294A] border border-line hover:border-accent hover:text-accent'
              }`}
            >
              {p.label || `${defaultTitle} ${idx + 1}`}
            </button>
          ))}
        </div>
      )}

      {isPdf ? (
        <div className={iframeHeightClass}>
          <iframe
            key={activeItem.url}
            src={`${activeItem.url}#toolbar=1&navpanes=1`}
            className="w-full h-full border-0"
            title={activeItem.label || defaultTitle}
          />
        </div>
      ) : (
        <div className="w-full bg-white p-2 sm:p-4 flex items-center justify-center relative">
          <img
            src={activeItem.url}
            alt={activeItem.label || defaultTitle}
            className="w-full max-h-[82vh] object-contain rounded-lg"
            loading="lazy"
          />
        </div>
      )}
    </div>
  );
}

export default function ExploreExperience({ project, activeTab: controlledTab, onTabChange }) {
  const [internalTab, setInternalTab] = useState('photos');
  const activeTab = controlledTab !== undefined ? controlledTab : internalTab;
  const setActiveTab = onTabChange || setInternalTab;
  const [uiState, setUiState] = useState({
    projectKey: project.id,
    slide: 0,
    video: 0,
    masterplan: 0,
    floorplan: 0,
    unitplan: 0,
    brochure: 0,
  });

  const getIndex = (field) => (uiState.projectKey === project.id ? uiState[field] : 0);
  const setIndex = (field, value) =>
    setUiState((prev) => ({
      projectKey: project.id,
      slide: prev.projectKey === project.id ? prev.slide : 0,
      video: prev.projectKey === project.id ? prev.video : 0,
      masterplan: prev.projectKey === project.id ? prev.masterplan : 0,
      floorplan: prev.projectKey === project.id ? prev.floorplan : 0,
      unitplan: prev.projectKey === project.id ? prev.unitplan : 0,
      brochure: prev.projectKey === project.id ? prev.brochure : 0,
      [field]: typeof value === 'function' ? value(prev.projectKey === project.id ? prev[field] : 0) : value,
    }));

  const currentSlide = getIndex('slide');
  const setCurrentSlide = (val) => setIndex('slide', val);
  const selectedVideoIdx = getIndex('video');
  const setSelectedVideoIdx = (val) => setIndex('video', val);
  const selectedMasterPlanIdx = getIndex('masterplan');
  const setSelectedMasterPlanIdx = (val) => setIndex('masterplan', val);
  const selectedFloorPlanIdx = getIndex('floorplan');
  const setSelectedFloorPlanIdx = (val) => setIndex('floorplan', val);
  const selectedUnitPlanIdx = getIndex('unitplan');
  const setSelectedUnitPlanIdx = (val) => setIndex('unitplan', val);
  const selectedBrochureIdx = getIndex('brochure');
  const setSelectedBrochureIdx = (val) => setIndex('brochure', val);

  const handleScrollToEnquire = (e) => {
    e.preventDefault();
    scrollToSectionById('enquire');
  };

  // Dynamic project-specific photo slides — uses CMS + non-hidden built-in slides, falling back to unique project photos
  const photoSlides = Array.isArray(project.photoSlides)
    ? project.photoSlides
    : getDefaultProjectPhotoSlides(project);

  // Dynamic tab definitions based on project data
  const baseTabs = [
    {
      id: 'photos',
      label: 'Photos',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      )
    },
    {
      id: 'videos',
      label: 'Videos',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z" />
        </svg>
      )
    },
    {
      id: 'masterplan',
      label: 'Master Plan',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
        </svg>
      )
    },
    {
      id: 'floorplan',
      label: project.type?.toLowerCase().includes('plot') ? 'Plot Plans' : project.type?.toLowerCase().includes('villa') ? 'Villa Plans' : 'Floor Plans',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
        </svg>
      )
    },
    ...(project.unitPlanImages?.length > 0 ? [{
      id: 'unitplan',
      label: 'Unit Plans',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )
    }] : []),
    {
      id: 'brochure',
      label: 'Brochure',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      )
    }
  ];

  // Carousel navigation
  const totalSlides = photoSlides.length;
  const activeSlide = currentSlide < totalSlides ? currentSlide : 0;
  const prevSlideIndex = (activeSlide - 1 + totalSlides) % totalSlides;
  const nextSlideIndex = (activeSlide + 1) % totalSlides;

  const handlePrev = () => {
    setCurrentSlide((prev) => (prev <= 0 || prev >= totalSlides ? totalSlides - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentSlide((prev) => (prev >= totalSlides - 1 ? 0 : prev + 1));
  };

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#EEF5FB] border-b border-line overflow-hidden" id="experience">
      <div className="max-w-[1620px] mx-auto px-4 sm:px-8 lg:px-12">
        
        {/* Title & Intro in Northstar Brand Palette */}
        <div className="mb-8 sm:mb-10 text-left">
          <p className="text-[13px] sm:text-[14px] tracking-[0.24em] uppercase text-accent font-body font-semibold mb-2">
            Explore the Experience
          </p>
          <h2 className="text-[34px] sm:text-[46px] lg:text-[54px] font-body font-normal text-[#07294A] leading-[1.12] tracking-tight">
            Step Into {project.name || project.shortName}
          </h2>
          <p className="text-muted text-[15px] sm:text-[16px] font-body font-light leading-relaxed mt-4 max-w-4xl">
            {project.experience?.shortLine || `Explore ${project.name} through plans, visual perspectives, curated lifestyle amenities, and project documentation.`}
          </p>
        </div>

        {/* Filter Pills Navigation Bar */}
        <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto pb-4 mb-8 sm:mb-10 no-scrollbar">
          {baseTabs.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setCurrentSlide(0);
                }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-[12.5px] sm:text-[13px] tracking-wide transition-all duration-300 shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#07294A] text-white shadow-md font-semibold border border-[#07294A]'
                    : 'bg-white text-[#07294A] border border-line hover:border-[#0B6FB5] hover:text-[#0B6FB5] hover:bg-[#EEF5FB] font-medium shadow-sm'
                }`}
              >
                <span className={isActive ? 'text-[#4FA3E3]' : 'text-[#0B6FB5]'}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

      </div>

      {/* Media Viewer Area */}
      <div className="relative w-full overflow-hidden">
        
        {/* 1. PHOTOS TAB: Peek Carousel */}
        {activeTab === 'photos' && (
          photoSlides.length === 0 ? (
            <div className="w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] mx-auto aspect-[16/9] rounded-2xl sm:rounded-3xl border border-line bg-white shadow-sm flex flex-col items-center justify-center p-8 text-center">
              <p className="text-[18px] text-[#07294A] font-medium mb-2">No experience photos added yet</p>
              <p className="text-[13.5px] text-muted max-w-md mb-5">
                Upload new photos in /admin → Project Media & Plans or request a visual tour from our team.
              </p>
              <a
                href="#enquire"
                onClick={handleScrollToEnquire}
                className="px-7 py-3 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-md transition-all"
              >
                Request Project Photos
              </a>
            </div>
          ) : (
          <div>
            <div className="relative flex items-center justify-center w-full">
              
              {/* Left Peek Sliver */}
              {totalSlides > 1 && (
                <>
                  <div 
                    onClick={handlePrev}
                    className="w-[4.5vw] sm:w-[5vw] lg:w-[5.2vw] aspect-[16/9] shrink-0 rounded-r-2xl sm:rounded-r-3xl overflow-hidden cursor-pointer opacity-75 hover:opacity-100 transition-all duration-300 shadow-md relative group select-none border-y border-r border-line"
                    title="Previous photo"
                  >
                    <img 
                      src={photoSlides[prevSlideIndex]?.image} 
                      alt=""
                      className="w-full h-full object-cover object-right group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-[#07294A]/10 group-hover:bg-transparent transition-colors" />
                  </div>

                  {/* Gap between left peek and center card */}
                  <div className="w-2.5 sm:w-3.5 lg:w-4 shrink-0" />
                </>
              )}

              {/* Center Main Slide */}
              <div className="w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] aspect-[16/9] shrink-0 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative z-20 bg-white border border-line">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide}
                    initial={{ opacity: 0, scale: 0.995 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.995 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full h-full relative group"
                  >
                    <img 
                      src={photoSlides[activeSlide]?.image} 
                      alt={photoSlides[activeSlide]?.title}
                      className="w-full h-full object-cover"
                    />

                    {/* Left / Right Navigators */}
                    {totalSlides > 1 && (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                          className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-white/90 hover:bg-white text-[#07294A] flex items-center justify-center shadow-xl transition-all cursor-pointer backdrop-blur-sm group-hover:scale-105 border border-line"
                          aria-label="Previous slide"
                        >
                          <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>

                        <button
                          onClick={(e) => { e.stopPropagation(); handleNext(); }}
                          className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-white/90 hover:bg-white text-[#07294A] flex items-center justify-center shadow-xl transition-all cursor-pointer backdrop-blur-sm group-hover:scale-105 border border-line"
                          aria-label="Next slide"
                        >
                          <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </>
                    )}

                  </motion.div>
                </AnimatePresence>
              </div>

              {totalSlides > 1 && (
                <>
                  {/* Gap between center card and right peek */}
                  <div className="w-2.5 sm:w-3.5 lg:w-4 shrink-0" />

                  {/* Right Peek Sliver */}
                  <div 
                    onClick={handleNext}
                    className="w-[4.5vw] sm:w-[5vw] lg:w-[5.2vw] aspect-[16/9] shrink-0 rounded-l-2xl sm:rounded-l-3xl overflow-hidden cursor-pointer opacity-75 hover:opacity-100 transition-all duration-300 shadow-md relative group select-none border-y border-l border-line"
                    title="Next photo"
                  >
                    <img 
                      src={photoSlides[nextSlideIndex]?.image} 
                      alt=""
                      className="w-full h-full object-cover object-left group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-[#07294A]/10 group-hover:bg-transparent transition-colors" />
                  </div>
                </>
              )}

            </div>

            {/* Slide Caption & Counter Bar */}
            <div className="max-w-[1400px] mx-auto px-6 sm:px-10 mt-5 sm:mt-6 flex flex-col sm:row items-start sm:items-center justify-between gap-3 text-left">
              <div>
                <h4 className="text-[16px] sm:text-[18px] font-body font-normal text-[#07294A]">
                  {photoSlides[activeSlide]?.title}
                </h4>
                <p className="text-[13px] text-muted font-body font-light">
                  {photoSlides[activeSlide]?.caption}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[12px] font-mono text-muted tracking-wider">
                  {String(activeSlide + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>
          )
        )}

        {/* 2. VIDEOS TAB */}
        {activeTab === 'videos' && (() => {
          const videos = project.experienceVideos || [];
          const safeVideoIdx = Math.min(selectedVideoIdx, Math.max(videos.length - 1, 0));
          const activeVideo = videos[safeVideoIdx];

          return (
            <div className="w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] mx-auto rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative bg-[#07294A] border border-line flex flex-col">
              {videos.length > 1 && (
                <div className="bg-[#041D35] px-4 sm:px-6 py-2.5 border-b border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {videos.map((vid, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedVideoIdx(idx)}
                      className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                        safeVideoIdx === idx
                          ? 'bg-[#0B6FB5] text-white shadow-xs'
                          : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')} &middot; {vid.label || 'Walkthrough Video'}
                    </button>
                  ))}
                </div>
              )}

              <div className="w-full aspect-[16/9] relative">
                {activeVideo?.youtubeId ? (
                  <iframe
                    key={activeVideo.youtubeId}
                    src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?rel=0`}
                    title={activeVideo.label || `${project.name} Video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : activeVideo?.isMp4 ? (
                  <video
                    key={activeVideo.url}
                    src={activeVideo.url}
                    poster={activeVideo.poster || project.heroImage}
                    controls
                    autoPlay={false}
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : activeVideo?.url || (project.walkthroughVideoLink && project.walkthroughVideoLink !== '#') ? (
                  <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
                    <div className="absolute inset-0 z-0">
                      <img src={project.heroImage} alt="" className="w-full h-full object-cover filter brightness-[0.35]" />
                    </div>
                    <div className="relative z-10 max-w-xl flex flex-col items-center">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-white mb-5">
                        <svg className="w-8 h-8 sm:w-10 sm:h-10 fill-current ml-1" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                      <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-[#4FA3E3] mb-2 font-body">
                        Cinematic Walkthrough
                      </span>
                      <h3 className="text-[26px] sm:text-[34px] font-body font-normal text-white mb-3">
                        {activeVideo?.label || `Experience ${project.name}`}
                      </h3>
                      <p className="text-[14px] text-white/80 font-light leading-relaxed mb-6">
                        {activeVideo?.caption ||
                          `Access the official walkthrough video and cinematic perspectives of ${project.shortName || project.name}.`}
                      </p>
                      <a
                        href={activeVideo?.url || project.walkthroughVideoLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-7 py-3 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-lg transition-all inline-flex items-center gap-2"
                      >
                        <span>Watch Walkthrough Video</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
                    <div className="absolute inset-0 z-0">
                      <img src={project.heroImage} alt="" className="w-full h-full object-cover filter brightness-[0.35]" />
                    </div>
                    <div className="relative z-10 max-w-xl flex flex-col items-center">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-white mb-5">
                        <svg className="w-8 h-8 sm:w-10 sm:h-10 fill-current ml-1" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                      <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-[#4FA3E3] mb-2 font-body">
                        Cinematic Walkthrough
                      </span>
                      <h3 className="text-[26px] sm:text-[34px] font-body font-normal text-white mb-3">
                        Experience {project.name}
                      </h3>
                      <p className="text-[14px] text-white/80 font-light leading-relaxed mb-6">
                        {`Video walkthrough and site footage for ${project.shortName || project.name} are available upon request.`}
                      </p>
                      <a
                        href="#enquire"
                        onClick={handleScrollToEnquire}
                        className="px-7 py-3 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-lg transition-all"
                      >
                        Request Video Walkthrough
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* 3. MASTER PLAN TAB */}
        {activeTab === 'masterplan' && (() => {
          const masterPlans = project.masterPlanItems || [];
          if (masterPlans.length > 0) {
            return (
              <PlanDocumentViewer
                items={masterPlans}
                selectedIndex={selectedMasterPlanIdx}
                onSelectIndex={setSelectedMasterPlanIdx}
                titlePrefix={project.shortName || project.name}
                defaultTitle="Official Master Plan"
                externalButtonLabel="View Master Plan"
              />
            );
          }

          return (
            <div className="w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] mx-auto aspect-[16/9] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative bg-white border border-line p-6 sm:p-10 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-[#EEF5FB] border border-[#0B6FB5]/20 flex items-center justify-center text-[#0B6FB5] mb-5">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-accent mb-2 font-body">
                Community Architecture
              </span>
              <h3 className="text-[26px] sm:text-[34px] font-body font-normal text-[#07294A] mb-3">
                {project.name} Master Plan
              </h3>
              <p className="text-[14px] text-muted font-light max-w-xl leading-relaxed mb-6">
                {project.specs?.find(s => s.label.toLowerCase().includes('area') || s.label.toLowerCase().includes('extent'))?.value
                  ? `Comprehensive site layout for ${project.shortName || project.name} across ${project.specs?.find(s => s.label.toLowerCase().includes('area') || s.label.toLowerCase().includes('extent'))?.value}, detailing vehicular and pedestrian movement, tower orientation, and open green spaces.`
                  : 'Comprehensive layout and architectural blueprint detailing spatial allocations, entry boulevards, internal zoning, and amenity orientation.'}
              </p>
              {project.masterPlanLink && project.masterPlanLink !== '#' ? (
                <a
                  href={project.masterPlanLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-7 py-3 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-md transition-all inline-flex items-center gap-2"
                >
                  <span>View Official Master Plan</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              ) : (
                <a
                  href="#enquire"
                  onClick={handleScrollToEnquire}
                  className="px-7 py-3 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-md transition-all"
                >
                  Request Master Plan Document
                </a>
              )}
            </div>
          );
        })()}

        {/* 4. FLOOR PLANS TAB */}
        {activeTab === 'floorplan' && (() => {
          const plans = project.floorPlanImages || [];
          if (plans.length > 0) {
            return (
              <PlanDocumentViewer
                items={plans}
                selectedIndex={selectedFloorPlanIdx}
                onSelectIndex={setSelectedFloorPlanIdx}
                titlePrefix={project.shortName || project.name}
                defaultTitle="Floor Plan"
              />
            );
          }

          return (
            <div className="w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] mx-auto aspect-[16/9] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative bg-white border border-line p-6 sm:p-10 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-[#EEF5FB] border border-[#0B6FB5]/20 flex items-center justify-center text-[#0B6FB5] mb-5">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                </svg>
              </div>
              <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-accent mb-2 font-body">
                Architectural Layouts
              </span>
              <h3 className="text-[26px] sm:text-[34px] font-body font-normal text-[#07294A] mb-3">
                {project.shortName || project.name} Unit & Floor Plans
              </h3>
              <p className="text-[14px] text-muted font-light max-w-xl leading-relaxed mb-6">
                {project.specs?.find(s => s.label.toLowerCase().includes('type') || s.label.toLowerCase().includes('size') || s.label.toLowerCase().includes('home'))?.value
                  ? `Detailed configurations covering ${project.specs?.find(s => s.label.toLowerCase().includes('type') || s.label.toLowerCase().includes('size') || s.label.toLowerCase().includes('home'))?.value}, featuring precise room dimensions, carpet area, and balcony orientations.`
                  : 'Proportioned floor plans designed for natural lighting, privacy, and functional efficiency.'}
              </p>
              <a
                href="#enquire"
                onClick={handleScrollToEnquire}
                className="px-7 py-3 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-md transition-all"
              >
                Request Detailed Floor Plans
              </a>
            </div>
          );
        })()}

        {/* 4B. UNIT PLANS TAB */}
        {activeTab === 'unitplan' && project.unitPlanImages?.length > 0 && (
          <PlanDocumentViewer
            items={project.unitPlanImages}
            selectedIndex={selectedUnitPlanIdx}
            onSelectIndex={setSelectedUnitPlanIdx}
            titlePrefix={project.shortName || project.name}
            defaultTitle="Unit Plan"
          />
        )}

        {/* 5. BROCHURE TAB */}
        {activeTab === 'brochure' && (() => {
          if (project.interactiveBrochureUrl) {
            return (
              <div className="w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] mx-auto rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative border border-line bg-white grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[380px] bg-[#2b4437]">
                  {project.heroImage && (
                    <img
                      src={project.heroImage}
                      alt={`${project.name} Interactive Brochure`}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#21362b]/90 via-[#2b4437]/25 to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6 text-white">
                    <span className="inline-block px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-[10.5px] font-semibold tracking-[0.18em] uppercase mb-2">
                      50-Page Flipbook &middot; PDF Download
                    </span>
                    <p className="text-[22px] sm:text-[26px] font-body font-normal leading-tight text-white">
                      {project.shortName || project.name} E-Brochure
                    </p>
                  </div>
                </div>
                <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center items-start text-left bg-[#F8F6F2]">
                  <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-accent mb-2 font-body">
                    Official Digital Edition
                  </span>
                  <h3 className="text-[28px] sm:text-[34px] font-body font-normal text-[#07294A] leading-tight mb-4">
                    Explore &amp; Download the {project.shortName || project.name} Brochure
                  </h3>
                  <p className="text-[14.5px] text-muted font-light leading-relaxed mb-7 max-w-lg">
                    Complete a quick one-time registration on our brochure portal to view the full 50-page interactive flipbook and download the official PDF.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={project.interactiveBrochureUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-7 py-3.5 rounded-full bg-[#07294A] hover:bg-[#0B6FB5] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-md transition-all inline-flex items-center gap-2"
                    >
                      <span>Open Interactive Brochure</span>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                    <a
                      href={project.interactiveBrochureUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-3.5 rounded-full bg-white border border-line hover:border-accent text-[#07294A] hover:text-accent text-[12px] tracking-[0.16em] uppercase font-semibold transition-all inline-flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      <span>Download PDF</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          }

          const brochures =
            project.brochureItems?.length > 0
              ? project.brochureItems
              : project.brochureUrl && project.brochureUrl !== '#'
                ? [{ label: `${project.shortName || project.name} Official Brochure`, url: project.brochureUrl, isPdf: isPdfAsset(project.brochureUrl) }]
                : [];

          if (brochures.length > 0) {
            return (
              <PlanDocumentViewer
                items={brochures}
                selectedIndex={selectedBrochureIdx}
                onSelectIndex={setSelectedBrochureIdx}
                titlePrefix={project.shortName || project.name}
                defaultTitle="Official Brochure"
                darkBar
                downloadLabel="Download Brochure"
                iframeHeightClass="w-full h-[70vh] sm:h-[85vh]"
                externalButtonLabel="View Brochure"
              />
            );
          }

          return (
            <div className="w-[86vw] sm:w-[87vw] lg:w-[88vw] max-w-[1400px] mx-auto rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl relative bg-white border border-line p-6 sm:p-10 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-[#EEF5FB] border border-[#0B6FB5]/20 flex items-center justify-center text-[#0B6FB5] mb-5">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <h3 className="text-[24px] sm:text-[30px] font-body font-normal text-[#07294A] mb-3">
                {project.name} Project Brochure
              </h3>
              <p className="text-[14px] text-muted font-light max-w-xl leading-relaxed mb-6">
                Brochure documentation is currently being compiled for this project.
              </p>
              <a
                href="#enquire"
                onClick={handleScrollToEnquire}
                className="px-7 py-3 rounded-full bg-[#0B6FB5] hover:bg-[#084E82] text-white text-[12px] tracking-[0.16em] uppercase font-semibold shadow-md transition-all"
              >
                Request Brochure via Email
              </a>
            </div>
          );
        })()}

      </div>

      {/* Slide Navigation Indicators (Bottom Dots) */}
      {activeTab === 'photos' && photoSlides.length > 0 && (
        <div className="flex items-center justify-center gap-1 mt-6 sm:mt-8">
          {photoSlides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center cursor-pointer"
              aria-label={`Go to slide ${idx + 1}`}
            >
              <span
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeSlide === idx
                    ? 'w-7 bg-[#07294A]'
                    : 'w-2 bg-[#CBD5E1] hover:bg-[#0B6FB5]'
                }`}
              />
            </button>
          ))}
        </div>
      )}

    </section>
  );
}
