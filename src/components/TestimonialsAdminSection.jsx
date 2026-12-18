'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { builtInAllTestimonials } from '../data/testimonialsData';
import BuiltInCmsSection from './BuiltInCmsSection';
import InlineDeleteButton from './InlineDeleteButton';
import {
  createTestimonial,
  deleteTestimonial,
  fetchTestimonials,
  updateTestimonial,
} from '../config/galleryApi';

function extractYouTubePreviewId(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) return '';
  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const candidate = url.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : '';
    }
    if (host.includes('youtube.com')) {
      const v = url.searchParams.get('v') || '';
      if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.replace(/^\/+/, '').split('/');
      if (['embed', 'shorts', 'live'].includes(parts[0]) && /^[A-Za-z0-9_-]{11}$/.test(parts[1] || '')) {
        return parts[1];
      }
    }
  } catch {
    return '';
  }
  return '';
}

const INITIAL_FORM = {
  type: 'video',
  name: '',
  project: '',
  youtubeUrl: '',
  caption: 'Watch Testimonial',
  quote: '',
  showOnHome: true,
};

export default function TestimonialsAdminSection({ onStatusChange }) {
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendMissing, setBackendMissing] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const refreshTestimonials = async () => {
    setLoading(true);
    try {
      const data = await fetchTestimonials();
      setTestimonials(data);
      setBackendMissing(false);
    } catch (err) {
      if (err?.status === 404) {
        setBackendMissing(true);
      } else {
        onStatusChange?.({ type: 'error', text: err.message || 'Could not load testimonials.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchTestimonials()
      .then((data) => {
        if (active) {
          setTestimonials(data);
          setBackendMissing(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404) setBackendMissing(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingItem(null);
  };

  const previewVideoId = form.type === 'video' ? extractYouTubePreviewId(form.youtubeUrl) : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onStatusChange?.({ type: 'error', text: 'Customer name is required.' });
      return;
    }
    if (form.type === 'video' && !previewVideoId) {
      onStatusChange?.({ type: 'error', text: 'Please enter a valid YouTube video URL or 11-character video ID.' });
      return;
    }
    if (form.type === 'quote' && !form.quote.trim()) {
      onStatusChange?.({ type: 'error', text: 'Please enter the written customer quote.' });
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await updateTestimonial(editingItem.dbId, form);
        onStatusChange?.({ type: 'success', text: `Updated testimonial for ${form.name}.` });
      } else {
        await createTestimonial(form);
        onStatusChange?.({ type: 'success', text: `Published testimonial by ${form.name}.` });
      }
      resetForm();
      await refreshTestimonials();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not save testimonial.' });
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (item) => {
    setEditingItem(item);
    setForm({
      type: item.type,
      name: item.name,
      project: item.project || '',
      youtubeUrl: item.youtubeId || '',
      caption: item.caption || 'Watch Testimonial',
      quote: item.quote || '',
      showOnHome: item.showOnHome !== false,
    });
  };

  const handleToggleHome = async (item) => {
    setBusyId(item.dbId);
    try {
      const nextShow = !item.showOnHome;
      await updateTestimonial(item.dbId, { showOnHome: nextShow });
      onStatusChange?.({
        type: 'success',
        text: `${item.name}'s review is now ${nextShow ? 'shown on Home + About pages' : 'shown only on About Company page'}.`,
      });
      await refreshTestimonials();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not update testimonial visibility.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item) => {
    setBusyId(item.dbId);
    try {
      await deleteTestimonial(item.dbId);
      if (editingItem?.dbId === item.dbId) resetForm();
      onStatusChange?.({ type: 'success', text: `Deleted testimonial from ${item.name}.` });
      await refreshTestimonials();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Failed to delete testimonial.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      {backendMissing && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-[13px] text-amber-900">
          Testimonials API endpoint returned 404. Push the updated backend repository and create the{' '}
          <code>testimonials</code> table in Supabase to publish customer reviews live.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 shadow-sm self-start">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-[18px] font-medium text-ink">
              {editingItem ? `Edit Testimonial` : 'Add Customer Testimonial'}
            </h2>
            {editingItem && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['video', 'quote'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, type: t }))}
                    className={`py-2 px-3 rounded-lg text-[12px] uppercase tracking-[0.14em] font-medium border transition-colors cursor-pointer ${
                      form.type === t
                        ? 'bg-[#0B6FB5] text-white border-[#0B6FB5]'
                        : 'bg-[#F8FAFC] text-ink border-line hover:border-accent'
                    }`}
                  >
                    {t === 'video' ? 'YouTube Video' : 'Written Quote'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Suresh Reddy"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Project / Home
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.project}
                  onChange={(e) => setForm((prev) => ({ ...prev, project: e.target.value }))}
                  placeholder="e.g. Allura Homeowner"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            {form.type === 'video' ? (
              <>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                    YouTube URL or Video ID *
                  </label>
                  <input
                    type="text"
                    value={form.youtubeUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, youtubeUrl: e.target.value }))}
                    placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                    required
                  />
                  {previewVideoId && (
                    <div className="mt-2 rounded-lg overflow-hidden border border-line aspect-video bg-slate-900">
                      <img
                        src={`https://img.youtube.com/vi/${previewVideoId}/hqdefault.jpg`}
                        alt="YouTube thumbnail preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                    Card Caption
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={form.caption}
                    onChange={(e) => setForm((prev) => ({ ...prev, caption: e.target.value }))}
                    placeholder="Watch Testimonial"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Written Review Quote *
                </label>
                <textarea
                  rows={4}
                  maxLength={600}
                  value={form.quote}
                  onChange={(e) => setForm((prev) => ({ ...prev, quote: e.target.value }))}
                  placeholder="Share the homeowner's experience..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                  required
                />
              </div>
            )}

            <label className="flex items-center gap-2.5 text-[13px] text-ink cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.showOnHome}
                onChange={(e) => setForm((prev) => ({ ...prev, showOnHome: e.target.checked }))}
                className="w-4 h-4 accent-[#0B6FB5] rounded"
              />
              Feature on Home page (as well as About Company)
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-full bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-medium hover:bg-accent transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingItem ? 'Update Testimonial' : 'Publish Testimonial'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-line">
            <div>
              <h2 className="text-[18px] font-medium text-ink">CMS Testimonials ({testimonials.length})</h2>
              <p className="text-[12px] text-muted mt-0.5">
                New reviews prepend cleanly into Home & About Company homeowner grids.
              </p>
            </div>
            <Link href="/#testimonials" className="text-[12px] text-[#0B6FB5] hover:underline">
              Open Testimonials →
            </Link>
          </div>

          {loading ? (
            <p className="text-[14px] text-muted py-10 text-center">Loading testimonials...</p>
          ) : testimonials.length === 0 ? (
            <p className="text-[14px] text-muted py-10 text-center">
              No CMS testimonials added yet. Manage default homeowner stories below.
            </p>
          ) : (
            <div className="space-y-3">
              {testimonials.map((item) => (
                <div
                  key={item.cmsKey}
                  className="rounded-xl border border-line bg-[#F8FAFC] p-4 flex gap-4 items-start"
                >
                  {item.type === 'video' ? (
                    <img
                      src={`https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`}
                      alt={item.name}
                      className="w-24 aspect-video object-cover rounded-lg border border-line shrink-0"
                    />
                  ) : (
                    <div className="w-24 aspect-video rounded-lg border border-line bg-[#EEF5FB] flex items-center justify-center text-[11px] uppercase tracking-widest text-[#0B6FB5] font-semibold shrink-0">
                      Quote
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[14px] font-semibold text-ink">{item.name}</h3>
                        {item.project && <p className="text-[12px] text-[#0B6FB5]">{item.project}</p>}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === item.dbId}
                          onClick={() => handleToggleHome(item)}
                          className="text-[11px] uppercase tracking-[0.12em] text-[#0B6FB5] hover:underline disabled:opacity-50 cursor-pointer"
                        >
                          {item.showOnHome ? 'Home + About' : 'About Only'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          className="text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[#0B6FB5] cursor-pointer"
                        >
                          Edit
                        </button>
                        <InlineDeleteButton
                          busy={busyId === item.dbId}
                          onConfirm={() => handleDelete(item)}
                        />
                      </div>
                    </div>
                    <p className="text-[13px] text-ink/80 mt-2 line-clamp-2">
                      {item.type === 'quote' ? `"${item.quote}"` : `Video ID: ${item.youtubeId} — ${item.caption}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BuiltInCmsSection
        module="testimonials"
        onStatusChange={onStatusChange}
        title="Built-in Customer Testimonials"
        subtitle="Default homeowner videos & reviews across Home and About Company. Delete to hide; restore anytime."
        items={builtInAllTestimonials.map((item) => ({
          itemKey: item.builtInKey,
          title: item.name || item.project || 'Homeowner Testimonial',
          badge: item.type === 'video' ? 'Video' : 'Quote',
          meta:
            item.type === 'quote'
              ? `${item.project || ''} — ${item.quote || ''}`
              : item.project || '',
          image:
            item.type === 'video'
              ? `https://img.youtube.com/vi/${item.id}/hqdefault.jpg`
              : undefined,
        }))}
      />
    </div>
  );
}
