import React from 'react';
import Link from 'next/link';
import { assetSrc } from '../utils/assetSrc';
import { projectsData } from '../data/projectsData';

// Import all logos
import l1 from '../assets/AllLogosColorfulWEBP/Norhstar_Allura.webp';
import l2 from '../assets/AllLogosColorfulWEBP/Northsatr_Airport.webp';
import l3 from '../assets/AllLogosColorfulWEBP/Northstar_Amgplaza.webp';
import l4 from '../assets/AllLogosColorfulWEBP/Northstar_Distrcit 1.webp';
import l5 from '../assets/AllLogosColorfulWEBP/Northstar_Eden Gardens.webp';
import l6 from '../assets/AllLogosColorfulWEBP/Northstar_Gardensuits.webp';
import l7 from '../assets/AllLogosColorfulWEBP/Golden Valley Logo Final Approved.webp';
import l8 from '../assets/AllLogosColorfulWEBP/Northstar_Hillside.webp';
import l9 from '../assets/AllLogosColorfulWEBP/Northstar_Leela.webp';
import l10 from '../assets/AllLogosColorfulWEBP/Northstar_Mangogrove.webp';
import l11 from '../assets/AllLogosColorfulWEBP/Northstar_Palacio.webp';
import l12 from '../assets/AllLogosColorfulWEBP/Northstar_Parkave.webp';
import l13 from '../assets/AllLogosColorfulWEBP/Northstar_Veda.webp';
import l14 from '../assets/project-logos/sanctuary.webp';

export default function ProjectLogos() {
  const logos = [
    { id: 'allura', name: 'Northstar Allura', src: assetSrc(l1), scale: 'scale-100' },
    { id: 'airport-boulevard', name: 'Northstar Airport Boulevard', src: assetSrc(l2), scale: 'scale-100' },
    { id: 'amg-plaza', name: 'Northstar AMG Plaza', src: assetSrc(l3), scale: 'scale-105' },
    { id: 'district-1', name: 'Northstar District 1', src: assetSrc(l4), scale: 'scale-100' },
    { id: 'eden-gardens', name: 'Northstar Eden Gardens', src: assetSrc(l5), scale: 'scale-100' },
    { id: 'garden-suites', name: 'Northstar Garden Suites', src: assetSrc(l6), scale: 'scale-100' },
    { id: 'golden-valley', name: 'Northstar Golden Valley', src: assetSrc(l7), scale: 'scale-150' },
    { id: 'hillside', name: 'Northstar Hillside', src: assetSrc(l8), scale: 'scale-100' },
    { id: 'leela', name: 'Northstar Leela', src: assetSrc(l9), scale: 'scale-100' },
    { id: 'mango-grove', name: 'Northstar Mango Grove', src: assetSrc(l10), scale: 'scale-100' },
    { id: 'sp-palacio', name: 'Northstar SP Palacio', src: assetSrc(l11), scale: 'scale-100' },
    { id: 'park-avenue', name: 'Northstar Park Avenue', src: assetSrc(l12), scale: 'scale-100' },
    { id: 'veda', name: 'Northstar Veda', src: assetSrc(l13), scale: 'scale-100' },
    { id: 'sanctuary', name: 'Northstar Sanctuary', src: assetSrc(l14), scale: 'scale-100' },
  ];
  
  // Duplicate array twice to ensure seamless infinite scroll
  const infiniteLogos = [...logos, ...logos, ...logos, ...logos];

  return (
    <section className="bg-bg py-[60px] border-t border-line overflow-hidden">
      <div className="max-w-[1280px] mx-auto px-10 max-[880px]:px-6 mb-10 text-center flex flex-col items-center">
        <p className="mb-2 text-[13px] sm:text-[14px] tracking-[0.24em] uppercase text-accent font-nav font-semibold">
          Our Portfolio
        </p>
        <h2 className="text-[clamp(28px,2.8vw,42px)] font-body font-normal text-ink leading-tight">
          A Legacy of Landmark Projects
        </h2>
      </div>
      
      {/* Marquee Container */}
      <div className="relative w-full flex overflow-hidden py-4">
        {/* Fading edges for a premium look */}
        <div className="absolute top-0 left-0 w-[150px] max-[880px]:w-[80px] h-full bg-gradient-to-r from-soft to-transparent z-10 pointer-events-none"></div>
        <div className="absolute top-0 right-0 w-[150px] max-[880px]:w-[80px] h-full bg-gradient-to-l from-soft to-transparent z-10 pointer-events-none"></div>
        
        {/* Scrolling Content */}
        <div className="flex animate-marquee w-max items-center">
          {infiniteLogos.map((logoItem, index) => {
            const href = projectsData[logoItem.id] ? `/project/${logoItem.id}` : '/coming-soon';
            return (
              <Link
                key={`${logoItem.id}-${index}`}
                href={href}
                title={logoItem.name}
                aria-label={`View ${logoItem.name}`}
                className="flex-shrink-0 w-[180px] h-[100px] mx-8 flex items-center justify-center transition-all duration-300 lg:hover:-translate-y-1 cursor-pointer group"
              >
                <div className={`w-full h-full flex items-center justify-center ${logoItem.scale}`}>
                  <img 
                    src={logoItem.src} 
                    alt={logoItem.name} 
                    className="max-w-full max-h-full object-contain transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
