'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { builtInMilestones } from '../data/timelineMilestones'
import { fetchHiddenKeySet, fetchTimelineMilestones, isGalleryApiConfigured } from '../config/galleryApi'

function resolveMilestoneHref(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  if (val.startsWith('#project/')) return `/${val.slice(1)}`;
  if (val.startsWith('#')) return `/${val}`;
  return val;
}

export default function Timeline() {
  const [cmsMilestones, setCmsMilestones] = useState([])
  const [hiddenTimelineKeys, setHiddenTimelineKeys] = useState(() => new Set())
  const [hoveredIndex, setHoveredIndex] = useState(null)
  const containerRef = useRef(null)
  const cardRefs = useRef([])

  useEffect(() => {
    if (!isGalleryApiConfigured()) return undefined
    let active = true

    Promise.allSettled([fetchTimelineMilestones(), fetchHiddenKeySet('timeline')])
      .then(([milestonesRes, hiddenRes]) => {
        if (!active) return
        if (milestonesRes.status === 'fulfilled' && Array.isArray(milestonesRes.value)) {
          setCmsMilestones(milestonesRes.value)
        }
        if (hiddenRes.status === 'fulfilled') {
          setHiddenTimelineKeys(hiddenRes.value)
        }
      })

    return () => {
      active = false
    }
  }, [])

  const milestones = useMemo(() => {
    const byYear = new Map()
    for (const item of builtInMilestones) {
      if (!hiddenTimelineKeys.has(String(item.year))) {
        byYear.set(String(item.year), { ...item, isBuiltIn: true })
      }
    }
    for (const item of cmsMilestones) {
      byYear.set(String(item.year), { ...item, isCms: true })
    }
    return Array.from(byYear.values()).sort((a, b) => Number(a.year) - Number(b.year))
  }, [cmsMilestones, hiddenTimelineKeys])

  const activeHoveredIndex =
    hoveredIndex !== null && hoveredIndex < milestones.length ? hoveredIndex : null

  // Smoothly ensure card stays completely visible when hovered/clicked
  const handleSelect = (idx) => {
    setHoveredIndex(idx);
    const card = cardRefs.current[idx];
    const container = containerRef.current;
    if (card && container) {
      const cardRect = card.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      
      // If card's right edge is clipped off the right
      if (cardRect.right > containerRect.right - 24) {
        container.scrollBy({
          left: cardRect.right - containerRect.right + 48,
          behavior: 'smooth'
        });
      } else if (cardRect.left < containerRect.left + 24) {
        container.scrollBy({
          left: cardRect.left - containerRect.left - 48,
          behavior: 'smooth'
        });
      }
    }
  };

  const handlePrev = () => {
    const nextIdx = activeHoveredIndex === null || activeHoveredIndex <= 0 ? milestones.length - 1 : activeHoveredIndex - 1;
    handleSelect(nextIdx);
  };

  const handleNext = () => {
    const nextIdx = activeHoveredIndex === null || activeHoveredIndex >= milestones.length - 1 ? 0 : activeHoveredIndex + 1;
    handleSelect(nextIdx);
  };

  return (
    <section id="timeline" className="bg-bg py-14 sm:py-20 overflow-hidden border-t border-line/60">
      
      {/* Eyebrow & Title */}
      <div className="text-center mb-6 sm:mb-10 px-4">
        <p className="text-[13px] sm:text-[14px] tracking-[0.28em] uppercase text-accent font-semibold font-nav mb-2">
          MILESTONES & HERITAGE
        </p>
        <h2 className="text-[32px] sm:text-[44px] lg:text-[52px] font-body font-normal text-ink tracking-tight">
          A Decade of Building Trust.
        </h2>
      </div>

      {/* Quick Navigation Year Pills & Next/Prev Controls */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 mb-5 sm:mb-6 flex items-center justify-between gap-3 sm:gap-4">
        {/* Year Pills Bar */}
        <div className="flex-1 min-w-0 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-1">
          {milestones.map((m, idx) => {
            const isActive = activeHoveredIndex === idx;
            const isMobileDefault = activeHoveredIndex === null && idx === 0;
            return (
              <button
                key={m.year}
                type="button"
                onClick={() => handleSelect(idx)}
                onMouseEnter={() => handleSelect(idx)}
                className={`px-3.5 sm:px-4 py-2 sm:py-1.5 rounded-full text-[13px] sm:text-[13.5px] font-mono tracking-wider transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-accent text-white font-semibold shadow-sm'
                    : isMobileDefault
                      ? 'max-sm:bg-accent max-sm:text-white max-sm:font-semibold max-sm:shadow-sm bg-soft text-accent font-medium hover:bg-accent/10'
                      : 'bg-soft text-accent font-medium hover:bg-accent/10'
                }`}
              >
                {m.year}
              </button>
            );
          })}
        </div>

        {/* Prev / Next Glide Arrows */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            className="w-8 h-8 rounded-full border border-line bg-white hover:bg-soft text-ink flex items-center justify-center transition-all shadow-sm cursor-pointer"
            aria-label="Previous milestone"
            title="Previous year"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="w-8 h-8 rounded-full border border-line bg-white hover:bg-soft text-ink flex items-center justify-center transition-all shadow-sm cursor-pointer"
            aria-label="Next milestone"
            title="Next year"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Mobile Featured Milestone Card (< 640px) ── */}
      {(() => {
        const mobileIndex = activeHoveredIndex ?? 0;
        const activeMilestone = milestones[mobileIndex] || milestones[0];
        if (!activeMilestone) return null;
        return (
          <div className="sm:hidden px-4">
            <div className="relative h-[410px] rounded-2xl overflow-hidden shadow-xl border border-line bg-[#041628]">
              <img
                src={activeMilestone.image}
                alt={activeMilestone.year}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-black/25" />
              <div className="relative z-10 h-full flex flex-col justify-between p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[12px] font-mono font-semibold tracking-wider text-white">
                    {activeMilestone.year}
                  </span>
                  <span className="text-[11px] font-mono text-white/80">
                    {String(mobileIndex + 1).padStart(2, '0')} / {String(milestones.length).padStart(2, '0')}
                  </span>
                </div>

                <div>
                  <h3 className="text-[24px] font-body font-normal leading-[1.2] mb-2 text-white !text-white tracking-tight">
                    <span>{activeMilestone.year}</span>
                    <span className="font-light mx-2 text-white/70">—</span>
                    <span>{activeMilestone.italicTitle}</span>
                  </h3>
                  <p className="text-[13.5px] text-white/90 !text-white/90 font-body font-normal leading-[1.6] line-clamp-4 mb-3.5">
                    {activeMilestone.description}
                  </p>
                  {(() => {
                    const resolvedHref = resolveMilestoneHref(activeMilestone.projectHref);
                    if (!resolvedHref) return null;
                    const linkClass = "inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/20 hover:bg-[#0B6FB5] text-white text-[12px] font-body font-medium backdrop-blur-md border border-white/30 transition-all";
                    const content = (
                      <>
                        <span>See more</span>
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                        </svg>
                      </>
                    );
                    if (/^https?:\/\//i.test(resolvedHref)) {
                      return (
                        <a href={resolvedHref} target="_blank" rel="noopener noreferrer" className={linkClass}>
                          {content}
                        </a>
                      );
                    }
                    return <Link href={resolvedHref} className={linkClass}>{content}</Link>;
                  })()}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Desktop Interactive Accordion Strip (sm+) ── */}
      <div 
        className="hidden sm:block w-full px-4 lg:px-6"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <div 
          ref={containerRef}
          className="w-full h-[520px] sm:h-[580px] lg:h-[620px] flex items-stretch gap-1 sm:gap-2 overflow-x-auto no-scrollbar scroll-smooth pr-6 sm:pr-10 lg:pr-2"
        >
          {milestones.map((milestone, idx) => {
            const isHovered = activeHoveredIndex === idx;
            const hasAnyHover = activeHoveredIndex !== null;

            return (
              <div
                key={milestone.year}
                ref={(el) => (cardRefs.current[idx] = el)}
                onMouseEnter={() => handleSelect(idx)}
                onClick={() => handleSelect(idx)}
                style={{
                  flex: hasAnyHover 
                    ? (isHovered ? '5 1 0%' : '1 1 0%') 
                    : '1 1 0%',
                  transition: 'flex 0.65s cubic-bezier(0.25, 1, 0.5, 1), min-width 0.65s cubic-bezier(0.25, 1, 0.5, 1)',
                }}
                className={`relative h-full rounded-[14px] sm:rounded-[20px] overflow-hidden cursor-pointer select-none ${
                  hasAnyHover
                    ? isHovered
                      ? 'min-w-[300px] sm:min-w-[420px] lg:min-w-[480px] xl:min-w-[540px] shadow-2xl z-20'
                      : 'min-w-[42px] sm:min-w-[54px] lg:min-w-[62px] xl:min-w-[70px] opacity-75 hover:opacity-90 z-10'
                    : 'min-w-[48px] sm:min-w-[64px] lg:min-w-[76px] xl:min-w-[88px] z-10'
                }`}
              >
                {/* Background Image - smooth zoom and un-grayscale on hover */}
                <img
                  src={milestone.image}
                  alt={milestone.year}
                  className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-out ${
                    isHovered 
                      ? 'grayscale-0 scale-105 brightness-100' 
                      : 'grayscale brightness-90 contrast-105'
                  }`}
                />

                {/* Overlays */}
                {isHovered ? (
                  // Active Expanded Overlay: High-contrast vignette gradient for reading text
                  <>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-black/25" />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
                  </>
                ) : (
                  // Inactive / Default Ghost Overlay: Translucent soft ice-blue wash for crisp theme-blue legibility
                  <div className="absolute inset-0 bg-[#EEF5FB]/65 hover:bg-[#EEF5FB]/45 transition-colors duration-300" />
                )}

                {/* Content Container */}
                <div className="relative z-10 w-full h-full flex flex-col justify-end p-5 sm:p-7 lg:p-10 text-white overflow-hidden">
                  
                  {isHovered ? (
                    // ── EXPANDED STATE ──
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.4, ease: "easeOut", delay: 0.08 }}
                      className="max-w-[520px]"
                    >
                      {/* Year — Italic Title */}
                      <h3 className="text-[26px] sm:text-[34px] lg:text-[40px] font-body font-normal leading-[1.18] mb-2.5 sm:mb-3 text-white !text-white tracking-tight break-words drop-shadow-md">
                        <span>{milestone.year}</span>
                        <span className="font-light mx-2 sm:mx-3 text-white/70">—</span>
                        <span className="font-normal text-white/95">{milestone.italicTitle}</span>
                      </h3>

                      {/* Description Paragraph */}
                      <p className="text-[14px] sm:text-[15px] lg:text-[16px] text-white/90 !text-white/90 font-body font-normal leading-[1.65] line-clamp-3 sm:line-clamp-4 drop-shadow-sm mb-3 sm:mb-4">
                        {milestone.description}
                      </p>

                      {/* Small "See more →" button / link */}
                      {(() => {
                        const resolvedHref = resolveMilestoneHref(milestone.projectHref);
                        if (!resolvedHref) return null;
                        const linkClass = "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-[#0B6FB5] text-white text-[12px] sm:text-[13px] font-body font-medium backdrop-blur-md border border-white/30 transition-all duration-200 cursor-pointer shadow-sm group/btn";
                        const content = (
                          <>
                            <span>See more</span>
                            <svg className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                            </svg>
                          </>
                        );
                        if (/^https?:\/\//i.test(resolvedHref)) {
                          return (
                            <a
                              href={resolvedHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className={linkClass}
                            >
                              {content}
                            </a>
                          );
                        }
                        return (
                          <Link href={resolvedHref} onClick={(e) => e.stopPropagation()} className={linkClass}>
                            {content}
                          </Link>
                        );
                      })()}
                    </motion.div>
                  ) : (
                    // ── COLLAPSED / INITIAL GHOST STATE ──
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="text-[22px] sm:text-[30px] lg:text-[36px] font-body font-semibold text-[#0B6FB5] tracking-tight drop-shadow-[0_1px_1px_rgba(255,255,255,0.7)] transition-transform duration-300">
                        {milestone.year}
                      </span>
                    </div>
                  )}

                </div>

              </div>
            );
          })}
        </div>
      </div>

    </section>
  );
}
