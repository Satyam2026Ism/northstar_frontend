'use client';

import { useState, useEffect, useMemo } from 'react';
import builtInBlogPosts from '../data/blogPostsFull.json';
import { fetchBlogPosts, fetchHiddenKeySet, isGalleryApiConfigured } from '../config/galleryApi';

/**
 * Loads CMS-published blog posts and merges them ahead of the built-in archive,
 * overriding any matching slug if edited through the CMS and excluding hidden built-in posts.
 * When `initialPosts` is provided by a Next.js Server Component, renders SSR content immediately.
 */
export function useBlogPosts(initialPosts = null) {
  const hasInitial = Array.isArray(initialPosts) && initialPosts.length > 0;
  const configured = isGalleryApiConfigured();
  const [cmsPosts, setCmsPosts] = useState([]);
  const [hiddenBlogKeys, setHiddenBlogKeys] = useState(() => new Set());
  const [loadingCms, setLoadingCms] = useState(configured && !hasInitial);

  useEffect(() => {
    if (!configured) return undefined;
    let active = true;

    Promise.allSettled([fetchBlogPosts(), fetchHiddenKeySet('blogs')])
      .then(([postsRes, hiddenRes]) => {
        if (!active) return;
        if (postsRes.status === 'fulfilled' && Array.isArray(postsRes.value)) {
          setCmsPosts(postsRes.value);
        }
        if (hiddenRes.status === 'fulfilled') {
          setHiddenBlogKeys(hiddenRes.value);
        }
      })
      .finally(() => {
        if (active) setLoadingCms(false);
      });

    return () => {
      active = false;
    };
  }, [configured]);

  const posts = useMemo(() => {
    if (hasInitial && cmsPosts.length === 0 && hiddenBlogKeys.size === 0) {
      return initialPosts;
    }

    const bySlug = new Map();
    const sortedCms = [...cmsPosts].sort((a, b) =>
      String(b.rawDate || '').localeCompare(String(a.rawDate || ''))
    );

    for (const post of sortedCms) {
      bySlug.set(post.slug, { ...post, isCms: true });
    }
    const basePosts = hasInitial ? initialPosts.filter((p) => !p.isCms) : builtInBlogPosts;
    for (const post of basePosts) {
      if (!bySlug.has(post.slug) && !hiddenBlogKeys.has(String(post.slug))) {
        bySlug.set(post.slug, post);
      }
    }
    return Array.from(bySlug.values());
  }, [cmsPosts, hiddenBlogKeys, hasInitial, initialPosts]);

  return { posts, cmsPosts, loadingCms };
}
