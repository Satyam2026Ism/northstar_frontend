import BlogListing from '../../components/BlogListing';
import JsonLd from '../../components/JsonLd';
import { buildNextPageSeo } from '../../utils/nextSeo';
import { getMergedBlogPosts } from '../../utils/serverBlogs';

export const revalidate = 60;

const seo = buildNextPageSeo('/blogs');
export const metadata = seo.metadata;

export default async function BlogsPage() {
  const posts = await getMergedBlogPosts();
  const postSummaries = posts.map(({ content, ...rest }) => rest);

  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <BlogListing initialPosts={postSummaries} />
    </>
  );
}
