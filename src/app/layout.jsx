import Script from 'next/script';
import { Montserrat } from 'next/font/google';
import '../index.css';
import SiteShell from '../components/SiteShell';
import { SITE_NAME, SITE_URL } from '../utils/seo';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-montserrat',
  display: 'swap',
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      'Northstar Homes — Crafted Plots, Luxury Villas & Gated Communities in Hyderabad & Visakhapatnam',
    template: '%s',
  },
  description:
    'Northstar Homes builds sustainable luxury villas, plotted developments, and gated communities across Hyderabad and Visakhapatnam (Vizag) — Sanctuary, Allura, SP Palacio, Park Avenue, and Golden Valley.',
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    siteName: SITE_NAME,
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body>
        <SiteShell>{children}</SiteShell>
        <Script
          src="https://api.leadcure.co/widget.js"
          data-org-key="8be12760-375c-4e3a-a8f1-7408fe5233b2"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
