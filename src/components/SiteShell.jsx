'use client';

import React, { useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ReactLenis } from 'lenis/react';
import Header from './Header';
import Footer from './Footer';
import ScheduleVisitModal from './ScheduleVisitModal';
import { projectsData } from '../data/projectsData';
import { hashToCleanPath } from '../utils/seo';
import { scrollToSectionById } from '../utils/hashNavigation';

export default function SiteShell({ children }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isHomeRoute = pathname === '/';

  // Preserve admin full-bleed layout styling without public chrome
  useEffect(() => {
    document.body.classList.toggle('northstar-route-admin', isAdminRoute);
    return () => document.body.classList.remove('northstar-route-admin');
  }, [isAdminRoute]);

  // Upgrade legacy hash URLs (e.g. /#project/allura, /#blogs) and handle section anchor scrolling
  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash;
      if (!hash) return;

      // On the Home route, #testimonials scrolls to the Home testimonials section rather than redirecting
      if (pathname === '/' && hash === '#testimonials') {
        const el = document.getElementById('testimonials');
        if (el) {
          scrollToSectionById('testimonials', null);
          return;
        }
      }

      const clean = hashToCleanPath(hash);
      if (clean && clean !== pathname) {
        router.replace(clean);
        return;
      }

      const targetId = hash.slice(1);
      if (targetId && document.getElementById(targetId)) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            scrollToSectionById(targetId, null);
          });
        });
      }
    };

    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [pathname, router]);

  const activeProject = useMemo(() => {
    if (!pathname.startsWith('/project/')) return null;
    const projectId = pathname.split('/')[2] || '';
    const detail = projectId ? projectsData[projectId] : null;
    return detail ? { id: projectId, name: detail.shortName || detail.name } : null;
  }, [pathname]);

  if (isAdminRoute) {
    return <>{children}</>;
  }

  const content = (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
      <ScheduleVisitModal activeProject={activeProject} />
    </div>
  );

  if (isHomeRoute) {
    return (
      <ReactLenis root options={{ lerp: 0.07, smoothWheel: true, wheelMultiplier: 1.1 }}>
        {content}
      </ReactLenis>
    );
  }

  return content;
}
