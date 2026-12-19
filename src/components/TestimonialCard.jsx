'use client';

import React from 'react';

export default function TestimonialCard({ item, onSelectVideo }) {
  const spanClass = item.spanClass || '';

  if (item.type === 'video') {
    const label = item.name || item.caption || 'Watch Testimonial';
    const altText = item.project ? `${label} — ${item.project}` : label;

    return (
      <div
        onClick={() => onSelectVideo(item)}
        className={`group relative aspect-[4/3] rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer bg-black/10 flex flex-col justify-end ${spanClass}`}
      >
        <img
          src={`https://img.youtube.com/vi/${item.id}/hqdefault.jpg`}
          alt={altText}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10 group-hover:from-black/95 transition-colors" />

        <div className="relative z-10 p-4 sm:p-5 flex items-center gap-3">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/20 backdrop-blur-md border border-white/40 flex items-center justify-center text-white shrink-0 group-hover:bg-white group-hover:text-ink group-hover:scale-110 transition-all duration-300 shadow-md">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-0.5">
              <path d="M5 3l14 9-14 9V3z" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] sm:text-[13.5px] font-body font-semibold text-white leading-snug truncate">
              {label}
            </p>
            {item.project && (
              <p className="text-[10px] sm:text-[10.5px] font-body font-medium tracking-[0.14em] uppercase text-white/80 truncate mt-0.5">
                {item.project}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isFullWidth = spanClass.includes('lg:col-span-4');

  return (
    <div
      className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between bg-[#F7F3ED] border border-[#E8DFD3] shadow-sm hover:shadow-md transition-shadow duration-300 ${
        isFullWidth ? 'md:flex-row md:items-center md:gap-8' : ''
      } ${spanClass}`}
    >
      <div>
        <span className="text-[36px] sm:text-[42px] font-serif text-[#C49A6C] leading-none mb-1 block select-none">
          “
        </span>
        <p className="text-[13.5px] sm:text-[14.5px] leading-[1.65] text-[#2C3E50] font-body font-normal">
          “{item.quote}”
        </p>
      </div>

      <div
        className={`mt-6 pt-3 border-t border-[#E8DFD3]/80 ${
          isFullWidth ? 'md:mt-0 md:pt-0 md:border-t-0 md:border-l md:pl-8 shrink-0' : ''
        }`}
      >
        <p className="text-[12px] sm:text-[12.5px] font-body font-bold tracking-[0.12em] uppercase text-ink">
          {item.name}
        </p>
        <p className="text-[10px] sm:text-[10.5px] font-body font-semibold tracking-[0.16em] uppercase text-[#8C6D46] mt-0.5">
          {item.project}
        </p>
      </div>
    </div>
  );
}
