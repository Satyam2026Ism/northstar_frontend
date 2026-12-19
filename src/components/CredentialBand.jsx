'use client';

import React, { useEffect, useRef } from 'react'
import { motion, useMotionValue, useTransform, animate, useInView } from 'framer-motion'
import { siteConfig } from '../siteConfig'

import { assetSrc } from '../utils/assetSrc'
// SVG icons from src/assets/credentials
import iconHourglass from '../assets/credentials/hourglass.svg'
import iconCustomers from '../assets/credentials/customers.svg'
import iconAwards from '../assets/credentials/award.svg'
import iconBuilding from '../assets/credentials/building.svg'
import iconArea from '../assets/credentials/area.svg'
import iconBuilding2 from '../assets/credentials/building2.svg'

const iconMap = {
  years: assetSrc(iconHourglass),
  customers: assetSrc(iconCustomers),
  awards: assetSrc(iconAwards),
  completed: assetSrc(iconBuilding),
  area: assetSrc(iconArea),
  ongoing: assetSrc(iconBuilding2),
}

function parseValue(val) {
  const strVal = String(val);
  const numMatch = strVal.match(/[\d\.]+/);
  if (!numMatch) return { num: NaN, prefix: strVal, suffix: '', isFloat: false };
  
  const numStr = numMatch[0];
  const num = parseFloat(numStr);
  const isFloat = numStr.includes('.');
  
  const splitIdx = strVal.indexOf(numStr);
  const prefix = strVal.substring(0, splitIdx);
  const suffix = strVal.substring(splitIdx + numStr.length);
  
  return { num, prefix, suffix, isFloat };
}

function AnimatedCounter({ value }) {
  const { num, prefix, suffix, isFloat } = parseValue(value);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.3 });
  const count = useMotionValue(0);
  
  const rounded = useTransform(count, (latest) => {
    return isFloat ? latest.toFixed(1) : Math.floor(latest);
  });

  useEffect(() => {
    if (isInView && !isNaN(num)) {
      const controls = animate(count, num, { duration: 2.2, ease: "easeOut" });
      return controls.stop;
    }
  }, [isInView, num, count]);

  if (isNaN(num)) return <span ref={ref}>{value}</span>;
  
  return (
    <span ref={ref}>
      {prefix}
      <motion.span>{rounded}</motion.span>
      {suffix}
    </span>
  );
}

export default function CredentialBand() {
  const stats = siteConfig.stats;

  return (
    <section className="bg-bg py-8 lg:py-10 border-y border-line" id="credentials">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        
        {/* Responsive Grid on Mobile/Tablet -> Single Divided Row on Desktop (lg+) */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-0 lg:divide-x lg:divide-line/70">
          
          {/* 1. Left / Top Label: A Legacy of Trust */}
          <div className="shrink-0 lg:pr-10 flex flex-col items-center lg:items-start justify-center text-center lg:text-left">
            <span className="text-[17px] sm:text-[19px] font-body font-medium text-ink whitespace-nowrap tracking-tight">
              A Legacy of Trust
            </span>
            <div className="w-12 h-[2.5px] bg-accent mt-2 rounded-full" />
          </div>

          {/* 2. All 6 Stats: 2x3 on phone, 3x2 on tablet, 6-in-a-row on desktop */}
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-6 gap-x-3 lg:gap-0 lg:divide-x lg:divide-line/70">
            {stats.map((stat) => (
              <div 
                key={stat.id} 
                className="flex flex-col items-center text-center px-2 sm:px-4 py-1.5 lg:py-2 group"
              >
                {/* Icon */}
                <div className="h-8 sm:h-10 flex items-center justify-center mb-1.5 sm:mb-2">
                  <img 
                    src={iconMap[stat.id]} 
                    alt="" 
                    className="h-7 w-7 sm:h-8 sm:w-8 object-contain transition-transform duration-300 group-hover:scale-110"
                    loading="lazy"
                  />
                </div>

                {/* Animated Number */}
                <h3 className="text-[22px] sm:text-[26px] lg:text-[30px] font-body font-normal text-ink leading-tight tracking-tight mb-1">
                  <AnimatedCounter value={stat.value} />
                </h3>

                {/* Metric Label */}
                <p className="text-[12px] sm:text-[13px] text-muted font-body font-medium tracking-wide leading-snug max-w-[140px]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

        </div>

      </div>
    </section>
  );
}
