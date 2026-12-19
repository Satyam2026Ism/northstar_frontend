import {
  SITE_NAME,
  SITE_URL,
  buildRouteSeoMeta,
  resolveRoute,
} from './seo';
import { getBlogIsoDate } from './serverBlogs';
import { projectsData } from '../data/projectsData';

function toAbsoluteImageUrl(imgPath) {
  if (!imgPath || typeof imgPath !== 'string') return '';
  if (/^https?:\/\//i.test(imgPath)) return imgPath;
  return `${SITE_URL}${imgPath.startsWith('/') ? imgPath : `/${imgPath}`}`;
}

export function buildNextPageSeo(pathname, blogPost = null) {
  const route = resolveRoute(pathname, '');
  const meta = buildRouteSeoMeta(route, blogPost);

  let resolvedImage = '';
  if (blogPost?.featured_image) {
    resolvedImage = toAbsoluteImageUrl(blogPost.featured_image);
  } else if (route.type === 'project' && route.projectId && projectsData[route.projectId]?.heroImage) {
    resolvedImage = toAbsoluteImageUrl(projectsData[route.projectId].heroImage);
  }

  let jsonLd = meta.jsonLd;
  if (route.type === 'blog' && blogPost && Array.isArray(jsonLd)) {
    const isoDate = getBlogIsoDate(blogPost);
    jsonLd = jsonLd.map((node) => {
      if (node?.['@type'] !== 'BlogPosting') return node;
      return {
        ...node,
        ...(isoDate ? { datePublished: isoDate, dateModified: isoDate } : {}),
        ...(resolvedImage ? { image: resolvedImage } : {}),
      };
    });
  }

  const isNoIndex = pathname === '/admin' || String(meta.robots || '').includes('noindex');

  /** @type {import('next').Metadata} */
  const metadata = {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: meta.canonicalUrl,
    },
    robots: isNoIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      siteName: SITE_NAME,
      type: meta.ogType || 'website',
      url: meta.canonicalUrl,
      title: meta.title,
      description: meta.description,
      ...(resolvedImage ? { images: [{ url: resolvedImage }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      ...(resolvedImage ? { images: [resolvedImage] } : {}),
    },
  };

  return { metadata, jsonLd, meta };
}
