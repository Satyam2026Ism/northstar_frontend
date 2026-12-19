'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import BuiltInCmsSection from './BuiltInCmsSection';
import InlineDeleteButton from './InlineDeleteButton';
import { projectsData } from '../data/projectsData';
import {
  createProjectProgressPhoto,
  deleteProjectProgressPhoto,
  fetchProjectProgressPhotos,
  updateProjectProgressPhoto,
  validateCmsImageFile,
} from '../config/galleryApi';

const PROJECT_OPTIONS = Object.values(projectsData)
  .map((proj) => ({
    id: proj.id,
    name: proj.name,
    location: proj.location || '',
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const PROJECT_NAME_MAP = Object.fromEntries(PROJECT_OPTIONS.map((p) => [p.id, p.name]));

const BUILT_IN_PROGRESS_ITEMS = PROJECT_OPTIONS.flatMap((opt) => {
  const proj = projectsData[opt.id];
  return (proj?.constructionProgress?.photos || []).map((photo) => ({
    projectId: proj.id,
    itemKey: `${proj.id}::${photo.id}`,
    title: photo.title || photo.stage || `${proj.name} Progress Photo`,
    badge: proj.name,
    meta: photo.stage || photo.desc || '',
    image: photo.image,
  }));
});

const INITIAL_FORM = {
  projectId: PROJECT_OPTIONS[0]?.id || 'sanctuary',
  caption: '',
  progressDate: '',
  file: null,
};

export default function ProjectProgressAdminSection({ onStatusChange }) {
  const [photos, setPhotos] = useState([]);
  const [filterProjectId, setFilterProjectId] = useState('all');
  const [loading, setLoading] = useState(true);
  const [backendMissing, setBackendMissing] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const fileInputRef = useRef(null);

  const refreshPhotos = async () => {
    setLoading(true);
    try {
      const data = await fetchProjectProgressPhotos();
      setPhotos(data);
      setBackendMissing(false);
    } catch (err) {
      if (err?.status === 404) {
        setBackendMissing(true);
      } else {
        onStatusChange?.({ type: 'error', text: err.message || 'Could not load project progress photos.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchProjectProgressPhotos()
      .then((data) => {
        if (active) {
          setPhotos(data);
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
    setForm((prev) => ({ ...INITIAL_FORM, projectId: prev.projectId || PROJECT_OPTIONS[0]?.id || 'sanctuary' }));
    setEditingPhoto(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setForm((prev) => ({ ...prev, file: null }));
      return;
    }
    const validationError = validateCmsImageFile(file);
    if (validationError) {
      onStatusChange?.({ type: 'error', text: validationError });
      e.target.value = '';
      return;
    }
    setForm((prev) => ({ ...prev, file }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.projectId) {
      onStatusChange?.({ type: 'error', text: 'Please select a project.' });
      return;
    }
    if (!editingPhoto && !form.file) {
      onStatusChange?.({ type: 'error', text: 'Please upload a construction progress image (JPG, PNG, or WEBP).' });
      return;
    }

    setSaving(true);
    try {
      if (editingPhoto) {
        await updateProjectProgressPhoto(editingPhoto.dbId, form);
        onStatusChange?.({ type: 'success', text: 'Construction progress photo updated.' });
      } else {
        await createProjectProgressPhoto(form);
        onStatusChange?.({ type: 'success', text: 'Construction progress photo published to project page.' });
      }
      resetForm();
      await refreshPhotos();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not save progress photo.' });
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (photo) => {
    setEditingPhoto(photo);
    setForm({
      projectId: photo.projectId,
      caption: photo.caption || '',
      progressDate: photo.date || '',
      file: null,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDelete = async (photo) => {
    setDeletingId(photo.dbId);
    try {
      await deleteProjectProgressPhoto(photo.dbId);
      if (editingPhoto?.dbId === photo.dbId) resetForm();
      onStatusChange?.({ type: 'success', text: 'Progress photo deleted.' });
      await refreshPhotos();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Failed to delete progress photo.' });
    } finally {
      setDeletingId(null);
    }
  };

  const visiblePhotos =
    filterProjectId === 'all' ? photos : photos.filter((p) => p.projectId === filterProjectId);

  return (
    <div className="space-y-8">
      {backendMissing && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-[13px] text-amber-900">
          Progress photos API endpoint returned 404. Push the updated backend repository and create the{' '}
          <code>project_progress_photos</code> table in Supabase to enable live uploads.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 shadow-sm self-start">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-[18px] font-medium text-ink">
              {editingPhoto ? 'Edit Progress Photo' : 'Add Construction Progress Photo'}
            </h2>
            {editingPhoto && (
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
                Project *
              </label>
              <select
                value={form.projectId}
                onChange={(e) => setForm((prev) => ({ ...prev, projectId: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                required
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
                Month / Stage Label
              </label>
              <input
                type="text"
                maxLength={40}
                value={form.progressDate}
                onChange={(e) => setForm((prev) => ({ ...prev, progressDate: e.target.value }))}
                placeholder="e.g. December 2026"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Caption
              </label>
              <textarea
                rows={2}
                maxLength={200}
                value={form.caption}
                onChange={(e) => setForm((prev) => ({ ...prev, caption: e.target.value }))}
                placeholder="e.g. Tower B 12th slab & clubhouse brickwork completed"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                {editingPhoto ? 'Replace Photo (optional)' : 'Site Photograph (JPG, PNG, WEBP up to 10 MB) *'}
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="w-full text-[13px] text-muted file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[11px] file:uppercase file:tracking-[0.14em] file:font-semibold file:bg-[#EEF5FB] file:text-[#0B6FB5] hover:file:bg-[#dcebf7] cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-full bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-medium hover:bg-accent transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Uploading...' : editingPhoto ? 'Update Progress Photo' : 'Upload Progress Photo'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-line">
            <div>
              <h2 className="text-[18px] font-medium text-ink">Uploaded Progress Updates</h2>
              <p className="text-[12px] text-muted mt-0.5">
                Displayed at the top of each project&apos;s Construction Progress viewer.
              </p>
            </div>
            <select
              value={filterProjectId}
              onChange={(e) => setFilterProjectId(e.target.value)}
              className="px-3 py-1.5 rounded-full border border-line bg-[#F8FAFC] text-[12px] text-ink focus:outline-none focus:border-accent"
            >
              <option value="all">All Projects ({photos.length})</option>
              {PROJECT_OPTIONS.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="text-[14px] text-muted py-10 text-center">Loading progress photos...</p>
          ) : visiblePhotos.length === 0 ? (
            <p className="text-[14px] text-muted py-10 text-center">
              No CMS construction progress photos uploaded yet for this filter.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visiblePhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-xl border border-line bg-[#F8FAFC] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-slate-200 relative overflow-hidden">
                    <img
                      src={photo.image}
                      alt={photo.caption || photo.projectId}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[#07294A] text-[10px] font-semibold tracking-wider uppercase shadow-sm">
                      {PROJECT_NAME_MAP[photo.projectId] || photo.projectId}
                    </span>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      {photo.date && (
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B6FB5] mb-1">
                          {photo.date}
                        </p>
                      )}
                      <p className="text-[13px] text-ink leading-snug">
                        {photo.caption || <span className="text-muted italic">No caption</span>}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-line">
                      <Link
                        href={`/project/${photo.projectId}`}
                        className="text-[11px] text-[#0B6FB5] hover:underline"
                      >
                        View Project →
                      </Link>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(photo)}
                          className="text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[#0B6FB5] cursor-pointer"
                        >
                          Edit
                        </button>
                        <InlineDeleteButton
                          busy={deletingId === photo.dbId}
                          onConfirm={() => handleDelete(photo)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BuiltInCmsSection
        module="progress"
        onStatusChange={onStatusChange}
        title="Built-in Construction Progress Photos"
        subtitle="Default progress photos inside project pages (filtered by the dropdown above). Delete or restore anytime."
        items={
          filterProjectId === 'all'
            ? BUILT_IN_PROGRESS_ITEMS
            : BUILT_IN_PROGRESS_ITEMS.filter((item) => item.projectId === filterProjectId)
        }
      />
    </div>
  );
}
