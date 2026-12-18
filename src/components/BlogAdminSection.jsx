'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import blogPostsData from '../data/blogPostsFull.json';
import BuiltInCmsSection from './BuiltInCmsSection';
import InlineDeleteButton from './InlineDeleteButton';
import {
  createBlogPost,
  deleteBlogPost,
  fetchBlogPosts,
  updateBlogPost,
  validateCmsImageFile,
} from '../config/galleryApi';

const CATEGORY_OPTIONS = [
  'Real Estate & Architecture',
  'Hyderabad Market',
  'Visakhapatnam Market',
  'NRI Corner',
  'Home Buying Guide',
  'Community & Lifestyle',
];

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}

const createInitialForm = () => ({
  title: '',
  slug: '',
  publishedDate: getTodayIso(),
  category: CATEGORY_OPTIONS[0],
  excerpt: '',
  content: '',
});

export default function BlogAdminSection({ onStatusChange }) {
  const [cmsPosts, setCmsPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [endpointMissing, setEndpointMissing] = useState(false);

  const [editingPost, setEditingPost] = useState(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [form, setForm] = useState(createInitialForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const fileInputRef = useRef(null);
  const contentRef = useRef(null);
  const formCardRef = useRef(null);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const rows = await fetchBlogPosts();
      setCmsPosts(rows);
      setEndpointMissing(false);
    } catch (err) {
      if (err?.status === 404) {
        setEndpointMissing(true);
      } else {
        onStatusChange({ type: 'error', text: err.message || 'Failed to load blog posts.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const clearPreview = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
  };

  const resetForm = () => {
    setEditingPost(null);
    setSlugLocked(false);
    setForm(createInitialForm());
    setSelectedFile(null);
    clearPreview();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleTitleChange = (value) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: !editingPost && !slugLocked ? toSlug(value) : prev.slug,
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateCmsImageFile(file);
    if (validationError) {
      onStatusChange({ type: 'error', text: validationError });
      e.target.value = '';
      return;
    }

    clearPreview();
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    onStatusChange({ type: '', text: '' });
  };

  const handleStartEdit = (post) => {
    clearPreview();
    setEditingPost(post);
    setSlugLocked(true);
    setForm({
      title: post.title || '',
      slug: post.slug || '',
      publishedDate: post.rawDate ? String(post.rawDate).slice(0, 10) : getTodayIso(),
      category: post.category || CATEGORY_OPTIONS[0],
      excerpt: post.excerpt || '',
      content: post.content || '',
    });
    setSelectedFile(null);
    setPreviewUrl(post.featured_image || post.src || '');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onStatusChange({ type: '', text: '' });
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const insertFormattingSnippet = (snippet, cursorOffset = 0) => {
    const el = contentRef.current;
    const current = form.content;
    if (!el) {
      setForm((prev) => ({ ...prev, content: `${prev.content}${prev.content ? '\n\n' : ''}${snippet}` }));
      return;
    }

    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const nextValue = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
    setForm((prev) => ({ ...prev, content: nextValue }));

    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length - cursorOffset;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    onStatusChange({ type: '', text: '' });

    const cleanSlug = toSlug(form.slug || form.title);
    if (!form.title.trim()) {
      onStatusChange({ type: 'error', text: 'Blog title is required.' });
      return;
    }
    if (!cleanSlug) {
      onStatusChange({ type: 'error', text: 'Please provide a valid URL slug.' });
      return;
    }
    if (!form.content.trim()) {
      onStatusChange({ type: 'error', text: 'Article content is required.' });
      return;
    }
    if (!editingPost && !selectedFile) {
      onStatusChange({ type: 'error', text: 'Please upload a cover image for the blog article.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        file: selectedFile,
        title: form.title.trim(),
        slug: cleanSlug,
        publishedDate: form.publishedDate || getTodayIso(),
        category: form.category.trim() || CATEGORY_OPTIONS[0],
        excerpt: form.excerpt.trim(),
        content: form.content.trim(),
      };

      if (editingPost) {
        await updateBlogPost(editingPost.dbId, payload);
        onStatusChange({ type: 'success', text: `Updated article "${payload.title}".` });
      } else {
        await createBlogPost(payload);
        onStatusChange({ type: 'success', text: `Published article "${payload.title}" to #blogs.` });
      }

      resetForm();
      await loadPosts();
    } catch (err) {
      onStatusChange({ type: 'error', text: err.message || 'Could not save blog article.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post) => {
    onStatusChange({ type: '', text: '' });
    setDeletingId(post.dbId);
    try {
      await deleteBlogPost(post.dbId);
      if (editingPost?.dbId === post.dbId) resetForm();
      onStatusChange({ type: 'success', text: `Removed blog article "${post.title}".` });
      await loadPosts();
    } catch (err) {
      onStatusChange({ type: 'error', text: err.message || 'Could not delete blog article.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {endpointMissing && (
        <div className="p-4 sm:p-5 rounded-xl bg-soft border border-accent/30 text-ink text-[13.5px] leading-relaxed">
          <p className="font-semibold text-accent mb-1">
            Backend Blog Table / Route Needed Before Publishing
          </p>
          <p className="text-muted">
            Your running API server returned <code className="px-1.5 py-0.5 rounded bg-white text-ink">404</code> for{' '}
            <code className="px-1.5 py-0.5 rounded bg-white text-ink">/blogs</code>. Run the new{' '}
            <code className="px-1.5 py-0.5 rounded bg-white text-ink">blog_posts</code> SQL in Supabase and push{' '}
            <code className="px-1.5 py-0.5 rounded bg-white text-ink">north_star_backend</code> to Render to publish blog articles live.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Publish / Edit Blog Post Form */}
        <div ref={formCardRef} className="lg:col-span-6 bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-1">
            <h3 className="text-[20px] font-medium text-ink">
              {editingPost ? 'Edit Blog Article' : 'Write & Publish Blog'}
            </h3>
            {editingPost && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11.5px] font-semibold uppercase tracking-wider text-muted hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
          <p className="text-[13.5px] text-muted mb-6">
            New articles publish directly to <Link href="/blogs" className="text-accent font-semibold underline">/blogs</Link> alongside your built-in articles.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="blog-title" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                Article Title *
              </label>
              <input
                id="blog-title"
                type="text"
                maxLength={220}
                required
                placeholder="e.g. Why South Hyderabad Plots Are Thriving in 2026"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-soft/60 border border-line text-ink text-[14.5px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="blog-slug" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                  URL Slug *
                </label>
                <input
                  id="blog-slug"
                  type="text"
                  maxLength={160}
                  required
                  placeholder="why-south-hyderabad-plots"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setForm((prev) => ({ ...prev, slug: toSlug(e.target.value) }));
                  }}
                  className="w-full px-4 py-2.5 rounded-lg bg-soft/60 border border-line text-ink text-[13.5px] font-mono focus:outline-none focus:border-accent focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label htmlFor="blog-date" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                  Published Date *
                </label>
                <input
                  id="blog-date"
                  type="date"
                  required
                  value={form.publishedDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, publishedDate: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-lg bg-soft/60 border border-line text-ink text-[14px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="blog-category" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                Category Tag
              </label>
              <select
                id="blog-category"
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-lg bg-soft/60 border border-line text-ink text-[14px] focus:outline-none focus:border-accent focus:bg-white transition-colors cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="blog-cover-input" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                Cover Image {editingPost ? '(Optional to replace)' : '*'}
              </label>
              <input
                ref={fileInputRef}
                id="blog-cover-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-[13.5px] text-muted file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-[12px] file:font-semibold file:uppercase file:tracking-wider file:bg-soft file:text-ink hover:file:bg-line/70 cursor-pointer"
              />
            </div>

            {previewUrl && (
              <div className="rounded-xl overflow-hidden border border-line bg-soft/40 aspect-[16/9] max-h-[210px]">
                <img src={previewUrl} alt="Blog cover preview" className="w-full h-full object-cover" />
              </div>
            )}

            <div>
              <label htmlFor="blog-excerpt" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                Short Summary / Excerpt (Optional)
              </label>
              <textarea
                id="blog-excerpt"
                rows={2}
                maxLength={400}
                placeholder="Leave blank to auto-generate from the first paragraph..."
                value={form.excerpt}
                onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-lg bg-soft/60 border border-line text-ink text-[13.5px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label htmlFor="blog-content" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink">
                  Article Content *
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => insertFormattingSnippet('\n\n## Section Heading\n\n')}
                    className="px-2 py-1 rounded bg-soft hover:bg-accent/10 text-[11px] font-semibold text-ink cursor-pointer"
                  >
                    + Heading
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormattingSnippet('\n\n### Subheading\n\n')}
                    className="px-2 py-1 rounded bg-soft hover:bg-accent/10 text-[11px] font-semibold text-ink cursor-pointer"
                  >
                    + Subheading
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormattingSnippet('\n- Key takeaway item\n- Second item\n')}
                    className="px-2 py-1 rounded bg-soft hover:bg-accent/10 text-[11px] font-semibold text-ink cursor-pointer"
                  >
                    + Bullets
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormattingSnippet('**bold text**', 2)}
                    className="px-2 py-1 rounded bg-soft hover:bg-accent/10 text-[11px] font-semibold text-ink cursor-pointer"
                  >
                    Bold
                  </button>
                </div>
              </div>
              <textarea
                ref={contentRef}
                id="blog-content"
                rows={9}
                maxLength={50000}
                required
                placeholder={'Write normal paragraphs separated by blank lines.\n\n## Add Section Headings Like This\n\n- Use dashes for bullet lists\n- Wrap text in **double stars** for bold'}
                value={form.content}
                onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-soft/60 border border-line text-ink text-[14px] leading-relaxed focus:outline-none focus:border-accent focus:bg-white transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={saving || endpointMissing}
              className="w-full px-6 py-3.5 rounded-lg bg-accent hover:bg-[#084E82] text-white text-[12.5px] tracking-[0.18em] uppercase font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingPost ? 'Save Blog Changes' : 'Publish Blog Article'}
            </button>
          </form>
        </div>

        {/* Published CMS Blog Articles */}
        <div className="lg:col-span-6 bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-line">
            <div>
              <h3 className="text-[20px] font-medium text-ink">
                CMS Published Blogs ({cmsPosts.length})
              </h3>
              <p className="text-[13px] text-muted mt-0.5">
                CMS-managed posts appear here; manage default articles in Built-in Blog Articles below.
              </p>
            </div>
            <Link href="/blogs" className="text-[12px] font-semibold text-accent hover:underline">
              Open Blogs Page &rarr;
            </Link>
          </div>

          {loading ? (
            <p className="text-[14px] text-muted py-10 text-center">Loading CMS blog articles...</p>
          ) : cmsPosts.length === 0 ? (
            <p className="text-[14px] text-muted py-10 text-center">
              No CMS blog posts added yet. Publish your first article using the editor on the left.
            </p>
          ) : (
            <div className="space-y-4">
              {cmsPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl border border-line bg-soft/30"
                >
                  <div className="w-full sm:w-36 aspect-[16/10] sm:aspect-[4/3] rounded-lg overflow-hidden bg-soft shrink-0">
                    <img
                      src={post.featured_image || post.src}
                      alt={post.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-soft border border-accent/25 text-accent text-[10.5px] font-semibold uppercase tracking-wider">
                          {post.category}
                        </span>
                        <span className="text-[11.5px] text-muted">{post.date}</span>
                      </div>
                      <h4 className="text-[15.5px] font-semibold text-ink mb-1 line-clamp-2">
                        {post.title}
                      </h4>
                      <p className="text-[12.5px] text-muted line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="px-3 py-1.5 rounded-lg bg-white border border-line hover:border-accent text-ink text-[11px] font-semibold uppercase tracking-wider transition-colors"
                      >
                        Read
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(post)}
                        className="px-3.5 py-1.5 rounded-lg bg-soft hover:bg-accent/10 text-accent text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        Edit
                      </button>
                      <InlineDeleteButton
                        busy={deletingId === post.dbId}
                        onConfirm={() => handleDelete(post)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BuiltInCmsSection
        module="blogs"
        onStatusChange={onStatusChange}
        title="Built-in Blog Articles"
        subtitle="Filter default articles, remove any outdated post from #blogs, or restore deleted ones anytime."
        items={blogPostsData.map((post) => ({
          itemKey: String(post.slug),
          title: post.title,
          badge: post.category || 'Built-in Article',
          meta: post.date || post.slug,
          image: post.featured_image,
        }))}
      />
    </div>
  );
}
