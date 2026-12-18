import { PROJECT_SEO, SITE_URL, STATIC_PAGE_SEO } from '../utils/seo';
import { getBlogIsoDate, getMergedBlogPosts } from '../utils/serverBlogs';

export const revalidate = 60;

export default async function sitemap() {
  const now = new Date();
  const entries = [];

  for (const routePath of Object.keys(STATIC_PAGE_SEO)) {
    const normalizedPath = routePath === '/' ? '' : routePath;
    entries.push({
      url: `${SITE_URL}${normalizedPath || '/'}`,
      lastModified: now,
      changeFrequency: routePath === '/' || routePath === '/blogs' ? 'weekly' : 'monthly',
      priority: routePath === '/' ? 1.0 : 0.8,
    });
  }

  for (const id of Object.keys(PROJECT_SEO)) {
    entries.push({
      url: `${SITE_URL}/project/${id}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    });
  }

  const blogPosts = await getMergedBlogPosts();
  for (const post of blogPosts) {
    if (!post?.slug) continue;
    const iso = getBlogIsoDate(post);
    entries.push({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: iso ? new Date(iso) : now,
      changeFrequency: 'monthly',
      priority: 0.7,
    });
  }

  return entries;
}
