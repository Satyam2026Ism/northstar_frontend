'use client';

import React, { useState } from 'react';
import { useTestimonials } from '../utils/useTestimonials';
import { useModalLock } from '../utils/useModalLock';
import TestimonialCard from './TestimonialCard';

export default function Testimonials() {
  const [activeVideo, setActiveVideo] = useState(null);
  const { homeList } = useTestimonials();
  useModalLock(Boolean(activeVideo), () => setActiveVideo(null));

  return (
    <section id="testimonials" className="bg-bg py-20 lg:py-28 border-t border-line overflow-hidden">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
        
        {/* ── Section Header matching mockup ── */}
        <div className="text-center mb-12 sm:mb-16">
          <div className="flex items-center justify-center gap-3 sm:gap-4 mb-3">
            <span className="w-8 sm:w-12 h-[1px] bg-[#C49A6C]/60" />
            <p className="text-[11px] sm:text-[12px] tracking-[0.28em] uppercase text-[#8C6D46] font-body font-semibold">
              OUR HOMEOWNERS
            </p>
            <span className="w-8 sm:w-12 h-[1px] bg-[#C49A6C]/60" />
          </div>
          <h2 className="text-[32px] sm:text-[42px] lg:text-[48px] font-body font-normal text-ink tracking-tight mb-4">
            Stories That Feel Like Home
          </h2>
          <div className="w-12 sm:w-16 h-[2px] bg-[#C49A6C] mx-auto" />
        </div>

        {/* ── 4-Column Grid: Alternating Video & Written Reviews ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {homeList.map((item, idx) => (
            <TestimonialCard
              key={item.cmsKey || item.id || `${item.name}-${idx}`}
              item={item}
              onSelectVideo={(selected) => setActiveVideo(selected.id)}
            />
          ))}
        </div>

      </div>

      {/* ── Video Modal Popup ── */}
      {activeVideo && (
        <div 
          className="fixed inset-0 z-[2147483647] bg-ink/90 backdrop-blur-sm flex items-center justify-center p-4 lg:p-10"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveVideo(null)}
        >
          <div 
            className="relative w-full max-w-[1000px] aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button 
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/10 hover:bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-white transition-colors cursor-pointer"
              onClick={() => setActiveVideo(null)}
              aria-label="Close video"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="w-5 h-5" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <iframe 
              src={`https://www.youtube.com/embed/${activeVideo}?autoplay=1`} 
              title="YouTube video player" 
              frameBorder="0" 
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        </div>
      )}
    </section>
  );
}
