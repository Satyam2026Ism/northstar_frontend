'use client';

import { useEffect, useMemo, useState } from 'react';
import { fetchHiddenKeySet, fetchTestimonials } from '../config/galleryApi';
import {
  companyTestimonials,
  getBuiltInTestimonialKey,
  homeTestimonials,
} from '../data/testimonialsData';

/**
 * Fetches CMS testimonials and merges them cleanly with built-in homeowner stories,
 * filtering out any built-in items hidden via CMS.
 */
export function useTestimonials() {
  const [cmsTestimonials, setCmsTestimonials] = useState([]);
  const [hiddenTestimonialKeys, setHiddenTestimonialKeys] = useState(() => new Set());

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchTestimonials(), fetchHiddenKeySet('testimonials')])
      .then(([rowsRes, hiddenRes]) => {
        if (!active) return;
        setCmsTestimonials(rowsRes.status === 'fulfilled' ? rowsRes.value || [] : []);
        setHiddenTestimonialKeys(hiddenRes.status === 'fulfilled' ? hiddenRes.value : new Set());
      });
    return () => {
      active = false;
    };
  }, []);

  const homeList = useMemo(() => {
    const visibleBuiltIn = homeTestimonials.filter(
      (item) => !hiddenTestimonialKeys.has(getBuiltInTestimonialKey(item))
    );
    const homeCms = cmsTestimonials.filter((item) => item.showOnHome !== false);
    if (!homeCms.length) return visibleBuiltIn;

    const lastBuiltIn = visibleBuiltIn[visibleBuiltIn.length - 1];
    const hasClosingFullSpan = Boolean(lastBuiltIn?.spanClass);
    if (hasClosingFullSpan) {
      return [...homeCms, ...visibleBuiltIn.slice(0, -1), lastBuiltIn];
    }
    return [...homeCms, ...visibleBuiltIn];
  }, [cmsTestimonials, hiddenTestimonialKeys]);

  const companyList = useMemo(() => {
    const visibleBuiltIn = companyTestimonials.filter(
      (item) => !hiddenTestimonialKeys.has(getBuiltInTestimonialKey(item))
    );
    return cmsTestimonials.length ? [...cmsTestimonials, ...visibleBuiltIn] : visibleBuiltIn;
  }, [cmsTestimonials, hiddenTestimonialKeys]);

  return { cmsTestimonials, homeList, companyList };
}
