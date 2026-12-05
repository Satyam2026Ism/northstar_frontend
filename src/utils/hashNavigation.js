const ABOUT_COMPANY_SECTION_MAP = {
  '#testimonials': 'testimonials',
  '#faqs': 'faqs',
};

const ABOUT_COMPANY_HASHES = new Set([
  '#about-company',
  '#company',
  '#about-us',
  ...Object.keys(ABOUT_COMPANY_SECTION_MAP),
]);

const EXACT_PAGE_HASHES = new Set([
  ...ABOUT_COMPANY_HASHES,
  '#leadership',
  '#about-leadership',
  '#legacy',
  '#awards',
  '#about/awards',
  '#about-awards',
  '#recognition',
  '#contact',
  '#contact-us',
  '#contact/general-enquiry',
  '#contact-general',
  '#contact/channel-partner',
  '#contact-channel-partner',
  '#channel-partner',
  '#contact/land-owner',
  '#contact-land-owner',
  '#land-owner',
  '#joint-development',
  '#contact/vendor',
  '#contact-vendor',
  '#vendor',
  '#contractor',
  '#home-loan-guide',
  '#resources/home-loan-guide',
  '#loan-guide',
  '#nri-guide',
  '#resources/nri-guide',
  '#nri',
  '#emi-calculator',
  '#calculator',
  '#resources/emi-calculator',
  '#blogs',
  '#blog',
  '#articles',
  '#resources/blogs',
  '#gallery',
  '#project-gallery',
  '#visual-gallery',
  '#admin',
  '#gallery-admin',
  '#cms',
  '#coming-soon',
]);

const PREFIX_PAGE_HASHES = ['#project/', '#sanctuary', '#careers', '#blog/'];

/**
 * Returns true if the given URL hash maps to a standalone full-page view
 * rather than an in-page section anchor on the home page.
 */
export function isDedicatedPageHash(hash = '') {
  if (!hash) return false;
  if (EXACT_PAGE_HASHES.has(hash)) return true;
  return PREFIX_PAGE_HASHES.some((prefix) => hash.startsWith(prefix));
}

/**
 * Returns true if the given hash renders the About Company page.
 */
export function isAboutCompanyHash(hash = '') {
  return ABOUT_COMPANY_HASHES.has(hash);
}

/**
 * Returns the section ID to scroll to inside About Company for a given hash, or null.
 */
export function getAboutCompanyTargetSection(hash = '') {
  return ABOUT_COMPANY_SECTION_MAP[hash] ?? null;
}

/**
 * Returns true if the hash points to a section anchor on the landing page
 * (e.g. #completed-projects, #ongoing-projects).
 */
export function isSectionHash(hash = '') {
  return Boolean(hash && hash.startsWith('#') && hash !== '#' && hash !== '#top' && !isDedicatedPageHash(hash));
}

/** Instantly resets scroll position to the top of the viewport. */
export function scrollToTopInstant() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function measureHeaderOffset(targetDocumentTop) {
  const rawVar = getComputedStyle(document.documentElement).getPropertyValue('--header-height');
  const measured = parseInt(rawVar, 10) || 76;
  // When scrolling past Hero (> 65vh), Header expands its top bar (~116-124px total).
  if (targetDocumentTop > window.innerHeight * 0.65) {
    return Math.max(measured, 118);
  }
  return measured;
}

/**
 * Scrolls accurately to a section element by ID, compensating for the fixed
 * header height and cooperating cleanly with Lenis smooth scrolling.
 */
export function scrollToSectionById(sectionId, lenis = null) {
  if (!sectionId) return;
  const el = document.getElementById(sectionId);
  if (!el) return;

  const currentY = window.scrollY || window.pageYOffset || 0;
  const rawTop = el.getBoundingClientRect().top + currentY;
  const headerOffset = measureHeaderOffset(rawTop);
  const destinationY = Math.max(0, Math.round(rawTop - headerOffset));

  const correctAfterArrival = () => {
    const settleDelay = lenis ? 120 : 550;
    window.setTimeout(() => {
      const refreshedEl = document.getElementById(sectionId);
      if (!refreshedEl) return;
      const latestY = window.scrollY || window.pageYOffset || 0;
      const actualHeader = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--header-height'),
        10
      ) || 76;
      const delta = refreshedEl.getBoundingClientRect().top - actualHeader;
      if (Math.abs(delta) > 8) {
        const refinedTop = Math.max(0, Math.round(latestY + delta));
        if (lenis) {
          lenis.scrollTo(refinedTop, { duration: 0.25 });
        } else {
          window.scrollTo({ top: refinedTop, behavior: 'smooth' });
        }
      }
    }, settleDelay);
  };

  if (lenis) {
    lenis.scrollTo(destinationY, {
      duration: 0.9,
      onComplete: correctAfterArrival,
    });
  } else {
    window.scrollTo({ top: destinationY, behavior: 'smooth' });
    correctAfterArrival();
  }
}
