'use client';

import React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { siteConfig } from '../siteConfig'
import { projectsData } from '../data/projectsData'

export default function OngoingProjects() {
  const ongoing = siteConfig.projects.filter(p => p.status === 'Ongoing');

  return (
    <section id="ongoing-projects" className="bg-bg border-t border-line pt-16 pb-8 max-[880px]:pt-10 max-[880px]:pb-6">
      <div className="max-w-[1280px] mx-auto px-10 max-[880px]:px-6">
        
        {/* Animated Section Header */}
        <motion.div 
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 flex flex-wrap justify-between items-end gap-6"
        >
          <div>
            <p className="mb-2 text-[13px] sm:text-[14px] tracking-[0.24em] uppercase text-accent font-nav font-semibold">
              Our Presence
            </p>
            <h2 className="text-[clamp(34px,3.8vw,52px)] leading-[1.12] font-body font-normal text-ink">
              Iconic Developments
            </h2>
          </div>
          <Link href="/coming-soon" className="text-[13px] sm:text-[14px] font-semibold tracking-[0.16em] uppercase text-accent hover:text-ink transition-colors flex items-center gap-2 font-body group">
            View All <span className="text-lg leading-none transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
          </Link>
        </motion.div>

        {/* 6-Column Bento Grid with Staggered Scroll Reveal */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 lg:gap-6">
          {ongoing.map((project, idx) => {
            // 3-2 pattern: First 3 take 2 cols each (3 across), Next 2 take 3 cols each (2 across)
            const isWide = idx % 5 === 3 || idx % 5 === 4;
            const spanClass = isWide ? 'lg:col-span-3' : 'lg:col-span-2';
            
            // Stagger delay within each visual row
            const staggerDelay = (idx % 3) * 0.15;

            const detail = projectsData[project.id];
            const projectUrl = detail ? `/project/${project.id}` : '/coming-soon';

            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 50, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{
                  duration: 0.85,
                  delay: staggerDelay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`group relative block rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 h-[410px] lg:h-[460px] ${spanClass}`}
              >
                <Link
                  href={projectUrl}
                  aria-label={`Explore Northstar ${project.name}`}
                  className="absolute inset-0 z-10"
                />

                {/* Background Image */}
                <div className="absolute inset-0 bg-[#D8E6F2]">
                  {project.image && (
                    <img
                      src={project.image}
                      alt={project.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                  )}
                </div>

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#04182D]/95 via-[#07294A]/50 to-transparent opacity-85 group-hover:opacity-95 transition-opacity duration-500" />

                {/* Top Tags - Staggered entrance */}
                <motion.div
                  initial={{ opacity: 0, y: -12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.18 }}
                  transition={{
                    duration: 0.6,
                    delay: staggerDelay + 0.15,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="pointer-events-none absolute top-5 left-5 flex gap-2 z-10"
                >
                  <span className="bg-white/95 backdrop-blur-sm text-ink text-[11px] sm:text-[12px] font-semibold tracking-widest uppercase px-3.5 py-1.5 rounded-full shadow-sm font-body">
                    {project.city}
                  </span>
                  <span className="bg-accent text-white text-[11px] sm:text-[12px] font-semibold tracking-widest uppercase px-3.5 py-1.5 rounded-full shadow-sm font-body">
                    Ongoing
                  </span>
                </motion.div>

                {/* Bottom Content - Staggered glide-up entrance */}
                <div className="pointer-events-none absolute bottom-0 left-0 w-full p-5 sm:p-6 lg:p-7 flex items-end justify-between gap-4 z-10">
                  <motion.div
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.18 }}
                    transition={{
                      duration: 0.65,
                      delay: staggerDelay + 0.22,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="min-w-0 flex-1 translate-y-1 group-hover:translate-y-0 transition-transform duration-500"
                  >
                    <h3 className="text-white !text-white font-body font-semibold text-[25px] lg:text-[30px] leading-tight mb-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                      {project.name}
                    </h3>
                    <p className="text-white/80 font-body font-normal text-[13.5px] tracking-wide">
                      Northstar {project.name} | {project.city}
                    </p>

                    {detail && (detail.rera || detail.permitNo || detail.reraLink) && (
                      <div className="mt-3 pt-2.5 border-t border-white/15 space-y-0.5 text-[11px] sm:text-[11.5px] leading-snug text-white/85 font-body">
                        {detail.rera && (
                          <p className="truncate">
                            <span className="text-white/60">RERA No.: </span>
                            <span className="font-mono text-white font-medium">{detail.rera}</span>
                          </p>
                        )}
                        {detail.permitNo && (
                          <p className="break-words">
                            <span className="text-white/60">{detail.permitLabel || 'Building Permit No.'}: </span>
                            <span className="font-mono text-white/95">{detail.permitNo}</span>
                            {detail.permitDate && (
                              <span className="text-white/70"> ({detail.permitDate})</span>
                            )}
                          </p>
                        )}
                        {detail.reraLink && (
                          <p>
                            <span className="text-white/60">RERA Website: </span>
                            <a
                              href={detail.reraLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="pointer-events-auto relative z-20 inline-flex items-center gap-1 text-[#7CC4FA] hover:text-white underline underline-offset-2 font-medium transition-colors"
                            >
                              <span>{detail.reraWebsiteLabel || 'rera.telangana.gov.in'}</span>
                              <span aria-hidden="true">↗</span>
                            </a>
                          </p>
                        )}
                      </div>
                    )}
                  </motion.div>

                  {/* Hover Arrow */}
                  <div className="shrink-0 w-11 h-11 rounded-full bg-white/20 backdrop-blur-md hidden sm:flex items-center justify-center text-white -translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-500 border border-white/30">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
