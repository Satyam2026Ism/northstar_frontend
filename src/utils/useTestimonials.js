import { useEffect, useMemo, useState } from 'react';
import { fetchTestimonials } from '../config/galleryApi';
import { companyTestimonials, homeTestimonials } from '../data/testimonialsData';

/**
 * Fetches CMS testimonials and merges them cleanly with built-in homeowner stories.
 */
export function useTestimonials() {
  const [cmsTestimonials, setCmsTestimonials] = useState([]);

  useEffect(() => {
    let active = true;
    fetchTestimonials()
      .then((rows) => {
        if (active) setCmsTestimonials(rows || []);
      })
      .catch(() => {
        if (active) setCmsTestimonials([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const homeList = useMemo(() => {
    const homeCms = cmsTestimonials.filter((item) => item.showOnHome !== false);
    if (!homeCms.length) return homeTestimonials;

    const lastBuiltIn = homeTestimonials[homeTestimonials.length - 1];
    const hasClosingFullSpan = Boolean(lastBuiltIn?.spanClass);
    if (hasClosingFullSpan) {
      return [...homeCms, ...homeTestimonials.slice(0, -1), lastBuiltIn];
    }
    return [...homeCms, ...homeTestimonials];
  }, [cmsTestimonials]);

  const companyList = useMemo(
    () => (cmsTestimonials.length ? [...cmsTestimonials, ...companyTestimonials] : companyTestimonials),
    [cmsTestimonials]
  );

  return { cmsTestimonials, homeList, companyList };
}
