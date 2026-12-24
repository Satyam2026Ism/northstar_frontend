'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import BuiltInCmsSection from './BuiltInCmsSection';
import InlineDeleteButton from './InlineDeleteButton';
import { projectsData } from '../data/projectsData';
import {
  createProjectMediaItem,
  deleteProjectMediaItem,
  fetchProjectMediaItems,
  updateProjectMediaItem,
  validateCmsMediaFile,
} from '../config/galleryApi';
import {
  PROJECT_MEDIA_SECTION_MAP,
  PROJECT_MEDIA_SECTION_OPTIONS,
  extractYouTubeVideoId,
  getBuiltInProjectMediaItems,
  isPdfAsset,
} from '../utils/projectMediaHelpers';

const PROJECT_OPTIONS = Object.values(projectsData)
  .map((proj) => ({
    id: proj.id,
    name: proj.name,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const PROJECT_NAME_MAP = Object.fromEntries(PROJECT_OPTIONS.map((p) => [p.id, p.name]));
const BUILT_IN_MEDIA_ITEMS = getBuiltInProjectMediaItems(projectsData);

const SECTION_TO_TAB_MAP = {
  photo: 'photos',
  video: 'videos',
  masterplan: 'masterplan',
  floorplan: 'floorplan',
  unitplan: 'unitplan',
  brochure: 'brochure',
};

const INITIAL_FORM = {
  projectId: PROJECT_OPTIONS[0]?.id || 'sanctuary',
  section: 'photo',
  title: '',
  subtitle: '',
  mediaUrl: '',
  sortOrder: 0,
  file: null,
};

export default function ProjectMediaAdminSection({ onStatusChange }) {
  const [items, setItems] = useState([]);
  const [filterProjectId, setFilterProjectId] = useState('all');
  const [filterSection, setFilterSection] = useState('all');
  const [loading, setLoading] = useState(true);
  const [backendMissing, setBackendMissing] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const fileInputRef = useRef(null);

  const refreshItems = async () => {
    setLoading(true);
    try {
      const data = await fetchProjectMediaItems();
      setItems(data);
      setBackendMissing(false);
    } catch (err) {
      if (err?.status === 404) {
        setBackendMissing(true);
      } else {
        onStatusChange?.({ type: 'error', text: err.message || 'Could not load project media & plans.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchProjectMediaItems()
      .then((data) => {
        if (!active) return;
        setItems(data);
        setBackendMissing(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404) {
          setBackendMissing(true);
        } else {
          onStatusChange?.({ type: 'error', text: err.message || 'Could not load project media & plans.' });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onStatusChange]);

  const resetForm = () => {
    setEditingItem(null);
    setForm((prev) => ({
      ...INITIAL_FORM,
      projectId: prev.projectId,
      section: prev.section,
    }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const sectionMeta = PROJECT_MEDIA_SECTION_MAP[form.section] || PROJECT_MEDIA_SECTION_OPTIONS[0];
  const allowPdfUpload = sectionMeta.accept === 'media';
  const videoPreviewId = form.section === 'video' ? extractYouTubeVideoId(form.mediaUrl) : '';

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const msg = validateCmsMediaFile(file, { allowPdf: allowPdfUpload });
    if (msg) {
      onStatusChange?.({ type: 'error', text: msg });
      e.target.value = '';
      setForm((prev) => ({ ...prev, file: null }));
      return;
    }
    onStatusChange?.({ type: '', text: '' });
    setForm((prev) => ({ ...prev, file }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    onStatusChange?.({ type: '', text: '' });

    if ((form.section === 'floorplan' || form.section === 'unitplan') && !form.title.trim()) {
      onStatusChange?.({ type: 'error', text: 'Please enter a title/label for this plan.' });
      return;
    }

    if (form.section === 'video' && !form.mediaUrl.trim()) {
      onStatusChange?.({ type: 'error', text: 'Please enter a YouTube URL or walkthrough video link.' });
      return;
    }

    if (form.section === 'photo' && !editingItem && !form.file) {
      onStatusChange?.({ type: 'error', text: 'Please choose an image file (JPG, PNG, WEBP) to upload.' });
      return;
    }

    if (
      ['masterplan', 'floorplan', 'unitplan', 'brochure'].includes(form.section) &&
      !editingItem &&
      !form.file &&
      !form.mediaUrl.trim()
    ) {
      onStatusChange?.({ type: 'error', text: 'Please upload a JPG/PNG/WEBP/PDF file or enter a link.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        projectId: form.projectId,
        section: form.section,
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        mediaUrl: form.section === 'photo' ? '' : form.mediaUrl.trim(),
        sortOrder: Number(form.sortOrder) || 0,
        file: form.section === 'video' ? null : form.file,
      };

      if (editingItem) {
        await updateProjectMediaItem(editingItem.dbId, payload);
        onStatusChange?.({ type: 'success', text: 'Updated project media / plan item.' });
      } else {
        await createProjectMediaItem(payload);
        onStatusChange?.({
          type: 'success',
          text: `Published to ${PROJECT_NAME_MAP[form.projectId] || form.projectId} (${sectionMeta.shortLabel}).`,
        });
      }

      resetForm();
      await refreshItems();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not save project media / plan item.' });
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (item) => {
    setEditingItem(item);
    setForm({
      projectId: item.projectId,
      section: item.section,
      title: item.title || '',
      subtitle: item.subtitle || '',
      mediaUrl: item.mimeType?.startsWith('image/') || item.mimeType === 'application/pdf' ? '' : item.url || '',
      sortOrder: item.sortOrder ?? 0,
      file: null,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
    onStatusChange?.({ type: '', text: '' });
  };

  const handleDelete = async (item) => {
    setDeletingId(item.dbId);
    try {
      await deleteProjectMediaItem(item.dbId);
      if (editingItem?.dbId === item.dbId) resetForm();
      onStatusChange?.({ type: 'success', text: 'Removed project media / plan item.' });
      await refreshItems();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not delete item.' });
    } finally {
      setDeletingId(null);
    }
  };

  const visibleItems = items.filter((item) => {
    if (filterProjectId !== 'all' && item.projectId !== filterProjectId) return false;
    if (filterSection !== 'all' && item.section !== filterSection) return false;
    return true;
  });

  const visibleBuiltInItems = BUILT_IN_MEDIA_ITEMS.filter((item) => {
    if (filterProjectId !== 'all' && item.projectId !== filterProjectId) return false;
    if (filterSection !== 'all' && item.section !== filterSection) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      {backendMissing && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[13.5px]">
          Project Media & Plans API returned 404. Push the updated backend repository and run the{' '}
          <code>project_media_items</code> table SQL in Supabase to enable live uploads.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Card */}
        <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[18px] font-medium text-ink">
              {editingItem ? 'Edit Project Media / Plan' : 'Add Project Media, Plan or Brochure'}
            </h2>
            {editingItem && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[12px] text-accent hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Project *
              </label>
              <select
                value={form.projectId}
                onChange={(e) => setForm((prev) => ({ ...prev, projectId: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
              >
                {PROJECT_OPTIONS.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Target Section *
              </label>
              <select
                value={form.section}
                onChange={(e) => {
                  const nextSection = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    section: nextSection,
                    file: null,
                    mediaUrl: nextSection === 'photo' ? '' : prev.mediaUrl,
                  }));
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
              >
                {PROJECT_MEDIA_SECTION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Title / Label {form.section === 'floorplan' || form.section === 'unitplan' ? '*' : '(Optional)'}
              </label>
              <input
                type="text"
                maxLength={160}
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder={
                  form.section === 'photo'
                    ? 'e.g. Clubhouse Dusk Elevation'
                    : form.section === 'video'
                      ? 'e.g. Aerial Walkthrough Tour'
                      : form.section === 'floorplan'
                        ? 'e.g. Tower A · Typical Floor Plan'
                        : form.section === 'unitplan'
                          ? 'e.g. East Facing 3 BHK · 2,450 Sq. Ft.'
                          : 'e.g. Phase 2 Layout / Brochure 2026'
                }
                required={form.section === 'floorplan' || form.section === 'unitplan'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
              />
            </div>

            {(form.section === 'photo' || form.section === 'video') && (
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Caption / Description (Optional)
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={form.subtitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Short caption shown below the slide or walkthrough card"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                />
              </div>
            )}

            {form.section === 'video' ? (
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  YouTube URL, MP4, or Video Link *
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.mediaUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, mediaUrl: e.target.value }))}
                  placeholder="https://www.youtube.com/watch?v=... or Drive link"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13.5px] text-ink focus:outline-none focus:border-accent"
                />
                {videoPreviewId && (
                  <div className="mt-2 rounded-lg overflow-hidden border border-line aspect-video bg-slate-900">
                    <img
                      src={`https://img.youtube.com/vi/${videoPreviewId}/hqdefault.jpg`}
                      alt="YouTube preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                    {form.section === 'photo'
                      ? editingItem
                        ? 'Replace Image (JPG, PNG, WEBP — optional)'
                        : 'Upload Photo (JPG, PNG, WEBP up to 10 MB) *'
                      : editingItem
                        ? 'Replace Image or PDF (optional)'
                        : 'Upload Image or PDF (JPG, PNG, WEBP, PDF up to 50 MB)'}
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={
                      allowPdfUpload
                        ? '.pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,application/pdf'
                        : '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'
                    }
                    onChange={handleFileChange}
                    className="w-full text-[13px] text-muted file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[11px] file:uppercase file:tracking-[0.14em] file:font-semibold file:bg-[#EEF5FB] file:text-[#0B6FB5] hover:file:bg-[#dcebf7] cursor-pointer"
                  />
                </div>

                {form.section !== 'photo' && (
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                      Or Paste External Document Link (Drive / PDF URL)
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={form.mediaUrl}
                      onChange={(e) => setForm((prev) => ({ ...prev, mediaUrl: e.target.value }))}
                      placeholder="https://... (leave empty if uploading file above)"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13.5px] text-ink focus:outline-none focus:border-accent"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Display Order (0 = First)
              </label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                className="w-32 px-3.5 py-2 rounded-lg border border-line bg-[#F8FAFC] text-[13.5px] text-ink focus:outline-none focus:border-accent"
              />
              <p className="text-[11px] text-muted mt-1 leading-snug">
                Built-in items sit at slots 0, 1, 2&hellip; Use 0 for first, a matching slot number (e.g. 5) to replace a hidden item&apos;s spot, or 99 for last.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-full bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-medium hover:bg-accent transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingItem ? 'Update Item' : 'Publish to Project Page'}
            </button>
          </form>
        </div>

        {/* CMS Items List Card */}
        <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-line">
            <div>
              <h2 className="text-[18px] font-medium text-ink">
                CMS Project Media & Plans ({visibleItems.length})
              </h2>
              <p className="text-[12px] text-muted mt-0.5">
                Published items appear immediately inside Photos, Videos, Master Plan, Floor Plans, Unit Plans, or Brochure tabs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterProjectId}
                onChange={(e) => setFilterProjectId(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-line bg-[#F8FAFC] text-[12px] text-ink focus:outline-none focus:border-accent"
              >
                <option value="all">All Projects ({items.length})</option>
                {PROJECT_OPTIONS.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
              </select>

              <select
                value={filterSection}
                onChange={(e) => setFilterSection(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-line bg-[#F8FAFC] text-[12px] text-ink focus:outline-none focus:border-accent"
              >
                <option value="all">All Sections</option>
                {PROJECT_MEDIA_SECTION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="text-[14px] text-muted py-10 text-center">Loading project media & plans...</p>
          ) : visibleItems.length === 0 ? (
            <p className="text-[14px] text-muted py-10 text-center">
              No CMS photos, videos, or plans added for this filter yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visibleItems.map((item) => {
                const isPdf = isPdfAsset(item.url, item.mimeType);
                const thumbSrc =
                  item.image ||
                  (item.youtubeId ? `https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg` : '');
                const secLabel = PROJECT_MEDIA_SECTION_MAP[item.section]?.shortLabel || item.section;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-line bg-[#F8FAFC] overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] bg-slate-200 relative overflow-hidden flex items-center justify-center">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt={item.title || item.section}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-[#07294A] px-4 text-center">
                          <span className="px-3 py-1 rounded-full bg-white border border-line text-[11px] font-bold uppercase tracking-widest mb-1">
                            {isPdf ? 'PDF Document' : item.section === 'video' ? 'Video Link' : 'External Link'}
                          </span>
                          <span className="text-[11px] text-muted truncate max-w-[210px]">
                            {item.url}
                          </span>
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[#07294A] text-[10px] font-semibold tracking-wider uppercase shadow-sm">
                        {PROJECT_NAME_MAP[item.projectId] || item.projectId} &middot; {secLabel}
                      </span>
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#07294A]/90 text-white text-[10px] font-semibold tracking-wider uppercase shadow-sm">
                        Order: {item.sortOrder ?? 0}
                      </span>
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <p className="text-[13.5px] font-semibold text-ink leading-snug">
                          {item.title || secLabel}
                        </p>
                        {item.subtitle && (
                          <p className="text-[12px] text-muted mt-1 line-clamp-2">{item.subtitle}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-line">
                        <Link
                          href={`/project/${item.projectId}?tab=${SECTION_TO_TAB_MAP[item.section] || 'photos'}`}
                          className="text-[11px] text-[#0B6FB5] hover:underline"
                        >
                          Open Tab →
                        </Link>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(item)}
                            className="text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[#0B6FB5] cursor-pointer"
                          >
                            Edit
                          </button>
                          <InlineDeleteButton
                            busy={deletingId === item.dbId}
                            onConfirm={() => handleDelete(item)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <BuiltInCmsSection
        module="project-media"
        onStatusChange={onStatusChange}
        title="Built-in Project Photos, Videos & Plans"
        subtitle="Default photos, videos, master plans, floor plans, unit plans, and brochures across projects (filtered by the dropdowns above). Delete or restore anytime."
        items={visibleBuiltInItems}
      />
    </div>
  );
}
