import React from 'react';
import { assetSrc } from '../utils/assetSrc';

/**
 * Framed editorial photography card with a bottom navy scrim and optional highlights,
 * matching Northstar Homes' architectural blue/cream visual palette.
 */
export default function EditorialImageCard({
  src,
  alt,
  accentText,
  items = [],
  eager = false,
  className = '',
}) {
  const hasOverlay = Boolean(accentText || items.length > 0);

  return (
    <div
      className={`w-full rounded-2xl overflow-hidden border border-[#C2D8EB] shadow-[0_18px_44px_rgba(7,41,74,0.12)] bg-[#07294A] relative group aspect-[4/3] ${className}`}
    >
      <img
        src={assetSrc(src)}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
      />

      {hasOverlay && (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-[#07294A]/95 via-[#07294A]/35 via-45% to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 z-10">
            {accentText && (
              <span className="text-[11px] tracking-[0.2em] uppercase font-body font-semibold text-[#7EB8E0] block mb-2">
                {accentText}
              </span>
            )}
            {items.length > 0 && (
              <ul className="space-y-1.5 list-none p-0 m-0">
                {items.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2.5 text-[13px] sm:text-[13.5px] font-medium text-white/95 drop-shadow-sm"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3898E2] flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
