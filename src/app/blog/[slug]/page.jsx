import { notFound } from 'next/navigation';
import BlogPost from '../../../components/BlogPost';
import JsonLd from '../../../components/JsonLd';
import { buildNextPageSeo } from '../../../utils/nextSeo';
import { getMergedBlogPostBySlug, getMergedBlogPosts } from '../../../utils/serverBlogs';

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const posts = await getMergedBlogPosts();
  return posts.filter((p) => p?.slug).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { post } = await getMergedBlogPostBySlug(slug);
  if (!post) {
    return {
      title: 'Post Not Found | Northstar Homes Journal',
      robots: { index: false, follow: false },
    };
  }
  return buildNextPageSeo(`/blog/${post.slug}`, post).metadata;
}

export default async function BlogArticlePage({ params }) {
  const { slug } = await params;
  const { post, prevPost, nextPost } = await getMergedBlogPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const seo = buildNextPageSeo(`/blog/${post.slug}`, post);

  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <BlogPost
        slug={post.slug}
        initialPost={post}
        initialPrevPost={prevPost}
        initialNextPost={nextPost}
      />
    </>
  );
}
