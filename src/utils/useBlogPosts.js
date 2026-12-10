import { useState, useEffect, useMemo } from 'react';
import builtInBlogPosts from '../data/blogPostsFull.json';
import { fetchBlogPosts, isGalleryApiConfigured } from '../config/galleryApi';

/**
 * Loads CMS-published blog posts and merges them ahead of the built-in archive,
 * overriding any matching slug if edited through the CMS.
 */
export function useBlogPosts() {
  const configured = isGalleryApiConfigured();
  const [cmsPosts, setCmsPosts] = useState([]);
  const [loadingCms, setLoadingCms] = useState(configured);

  useEffect(() => {
    if (!configured) return undefined;
    let active = true;

    fetchBlogPosts()
      .then((rows) => {
        if (active && Array.isArray(rows)) {
          setCmsPosts(rows);
        }
      })
      .catch(() => {
        // Keep built-in blog archive visible if CMS endpoint is unavailable
      })
      .finally(() => {
        if (active) setLoadingCms(false);
      });

    return () => {
      active = false;
    };
  }, [configured]);

  const posts = useMemo(() => {
    const bySlug = new Map();
    const sortedCms = [...cmsPosts].sort((a, b) =>
      String(b.rawDate || '').localeCompare(String(a.rawDate || ''))
    );

    for (const post of sortedCms) {
      bySlug.set(post.slug, { ...post, isCms: true });
    }
    for (const post of builtInBlogPosts) {
      if (!bySlug.has(post.slug)) {
        bySlug.set(post.slug, post);
      }
    }
    return Array.from(bySlug.values());
  }, [cmsPosts]);

  return { posts, cmsPosts, loadingCms };
}
