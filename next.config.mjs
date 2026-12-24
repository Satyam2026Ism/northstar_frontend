const DEFAULT_BACKEND_URL = 'https://northstar-backend-esq4.onrender.com';
const backendBaseUrl = (
  process.env.GALLERY_API_URL ||
  process.env.NEXT_PUBLIC_GALLERY_API_URL ||
  DEFAULT_BACKEND_URL
)
  .trim()
  .replace(/\/+$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/brochures/golden-valley.pdf',
        has: [{ type: 'query', key: 'download' }],
        headers: [
          {
            key: 'Content-Disposition',
            value: 'attachment; filename="Northstar-Golden-Valley-Brochure.pdf"',
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/gallery-api/:path*',
        destination: `${backendBaseUrl}/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      { source: '/blog', destination: '/blogs', permanent: true },
      { source: '/articles', destination: '/blogs', permanent: true },
      { source: '/resources/blogs', destination: '/blogs', permanent: true },
      { source: '/about', destination: '/about-company', permanent: true },
      { source: '/about-us', destination: '/about-company', permanent: true },
      { source: '/company', destination: '/about-company', permanent: true },
      { source: '/about-leadership', destination: '/leadership', permanent: true },
      { source: '/legacy', destination: '/awards', permanent: true },
      { source: '/about/awards', destination: '/awards', permanent: true },
      { source: '/about-awards', destination: '/awards', permanent: true },
      { source: '/recognition', destination: '/awards', permanent: true },
      { source: '/contact-us', destination: '/contact', permanent: true },
      { source: '/contact/general-enquiry', destination: '/contact', permanent: true },
      { source: '/contact-general', destination: '/contact', permanent: true },
      { source: '/channel-partner', destination: '/contact/channel-partner', permanent: true },
      { source: '/contact-channel-partner', destination: '/contact/channel-partner', permanent: true },
      { source: '/land-owner', destination: '/contact/land-owner', permanent: true },
      { source: '/contact-land-owner', destination: '/contact/land-owner', permanent: true },
      { source: '/joint-development', destination: '/contact/land-owner', permanent: true },
      { source: '/vendor', destination: '/contact/vendor', permanent: true },
      { source: '/contractor', destination: '/contact/vendor', permanent: true },
      { source: '/contact-vendor', destination: '/contact/vendor', permanent: true },
      { source: '/loan-guide', destination: '/home-loan-guide', permanent: true },
      { source: '/resources/home-loan-guide', destination: '/home-loan-guide', permanent: true },
      { source: '/nri', destination: '/nri-guide', permanent: true },
      { source: '/resources/nri-guide', destination: '/nri-guide', permanent: true },
      { source: '/calculator', destination: '/emi-calculator', permanent: true },
      { source: '/resources/emi-calculator', destination: '/emi-calculator', permanent: true },
      { source: '/project-gallery', destination: '/gallery', permanent: true },
      { source: '/visual-gallery', destination: '/gallery', permanent: true },
      { source: '/gallery-admin', destination: '/admin', permanent: true },
      { source: '/cms', destination: '/admin', permanent: true },
      { source: '/project/district1', destination: '/project/district-1', permanent: true },
      { source: '/sanctuary', destination: '/project/sanctuary', permanent: true },
      { source: '/allura', destination: '/project/allura', permanent: true },
      { source: '/sp-palacio', destination: '/project/sp-palacio', permanent: true },
      { source: '/park-avenue', destination: '/project/park-avenue', permanent: true },
      { source: '/golden-valley', destination: '/project/golden-valley', permanent: true },
      { source: '/district-1', destination: '/project/district-1', permanent: true },
      { source: '/airport-boulevard', destination: '/project/airport-boulevard', permanent: true },
      { source: '/hillside', destination: '/project/hillside', permanent: true },
      { source: '/veda', destination: '/project/veda', permanent: true },
      { source: '/eden-gardens', destination: '/project/eden-gardens', permanent: true },
      { source: '/leela', destination: '/project/leela', permanent: true },
      { source: '/amg-plaza', destination: '/project/amg-plaza', permanent: true },
      { source: '/garden-suites', destination: '/project/garden-suites', permanent: true },
      { source: '/about.php', destination: '/about-company', permanent: true },
      { source: '/sp-palacio.php', destination: '/project/sp-palacio', permanent: true },
      { source: '/sanctuary.php', destination: '/project/sanctuary', permanent: true },
      { source: '/allura.php', destination: '/project/allura', permanent: true },
      { source: '/veda.php', destination: '/project/veda', permanent: true },
      { source: '/airport-boulevard.php', destination: '/project/airport-boulevard', permanent: true },
    ];
  },
};

export default nextConfig;
