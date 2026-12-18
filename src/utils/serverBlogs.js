import builtInBlogPostsFull from '../data/blogPostsFull.json';
import builtInBlogPostsMeta from '../data/blogPosts.json';

const DEFAULT_BACKEND_URL = 'https://northstar-backend-esq4.onrender.com';

const META_BY_SLUG = new Map(
  (Array.isArray(builtInBlogPostsMeta) ? builtInBlogPostsMeta : []).map((p) => [p.slug, p])
);

function getServerApiUrl() {
  return (
    process.env.GALLERY_API_URL ||
    process.env.NEXT_PUBLIC_GALLERY_API_URL ||
    DEFAULT_BACKEND_URL
  )
    .trim()
    .replace(/\/+$/, '');
}

async function fetchServerJson(path) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${getServerApiUrl()}${path}`, {
      next: { revalidate: 60 },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getBlogIsoDate(post) {
  if (!post) return undefined;
  const meta = META_BY_SLUG.get(post.slug);
  if (meta?.date) return String(meta.date).slice(0, 10);
  if (post.rawDate) {
    const iso = String(post.rawDate).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  }
  if (post.date) {
    const parsed = new Date(post.date);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return undefined;
}

export async function getMergedBlogPosts() {
  const [blogsData, hiddenData] = await Promise.all([
    fetchServerJson('/blogs'),
    fetchServerJson('/hidden-items?module=blogs'),
  ]);

  const cmsPosts = Array.isArray(blogsData?.posts) ? blogsData.posts : [];
  const hiddenKeys = new Set(
    (Array.isArray(hiddenData?.items) ? hiddenData.items : []).map((item) => String(item.itemKey))
  );

  const bySlug = new Map();
  const sortedCms = [...cmsPosts].sort((a, b) =>
    String(b.rawDate || '').localeCompare(String(a.rawDate || ''))
  );

  for (const post of sortedCms) {
    if (post?.slug) {
      bySlug.set(post.slug, { ...post, isCms: true });
    }
  }

  for (const post of builtInBlogPostsFull) {
    if (post?.slug && !bySlug.has(post.slug) && !hiddenKeys.has(String(post.slug))) {
      bySlug.set(post.slug, post);
    }
  }

  return Array.from(bySlug.values());
}

export async function getMergedBlogPostBySlug(slug) {
  const posts = await getMergedBlogPosts();
  const index = posts.findIndex((p) => p.slug === slug);
  if (index === -1) {
    return { post: null, prevPost: null, nextPost: null, posts: [] };
  }
  const prev = index > 0 ? posts[index - 1] : null;
  const next = index < posts.length - 1 ? posts[index + 1] : null;
  return {
    post: posts[index],
    prevPost: prev ? { slug: prev.slug, title: prev.title } : null,
    nextPost: next ? { slug: next.slug, title: next.title } : null,
    posts,
  };
}
