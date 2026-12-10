import React, { useState, useEffect, useRef, useMemo } from 'react';
import { builtInMilestones } from '../data/timelineMilestones';
import { projectsData } from '../data/projectsData';
import {
  createTimelineMilestone,
  deleteTimelineMilestone,
  fetchTimelineMilestones,
  updateTimelineMilestone,
  validateCmsImageFile,
} from '../config/galleryApi';

const PROJECT_LINK_OPTIONS = Object.values(projectsData).map((p) => ({
  label: p.name,
  href: `#project/${p.id}`,
}));

const INITIAL_FORM = {
  year: '',
  title: '',
  description: '',
  projectHref: '',
};

export default function TimelineAdminSection({ onStatusChange }) {
  const [cmsMilestones, setCmsMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [endpointMissing, setEndpointMissing] = useState(false);

  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const fileInputRef = useRef(null);
  const formCardRef = useRef(null);

  const loadMilestones = async () => {
    setLoading(true);
    try {
      const rows = await fetchTimelineMilestones();
      setCmsMilestones(rows);
      setEndpointMissing(false);
    } catch (err) {
      if (err?.status === 404) {
        setEndpointMissing(true);
      } else {
        onStatusChange({ type: 'error', text: err.message || 'Failed to load timeline milestones.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMilestones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const cmsYearSet = useMemo(
    () => new Set(cmsMilestones.map((m) => String(m.year))),
    [cmsMilestones]
  );

  const selectedPresetHref = useMemo(() => {
    if (!form.projectHref) return '';
    return PROJECT_LINK_OPTIONS.some((p) => p.href === form.projectHref)
      ? form.projectHref
      : '__custom__';
  }, [form.projectHref]);

  const clearPreview = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
  };

  const resetForm = () => {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setSelectedFile(null);
    clearPreview();
    if (fileInputRef.current) fileInputRef.current.value = '';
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

  const handleStartEdit = (item) => {
    clearPreview();
    setEditingItem(item);
    setForm({
      year: String(item.year || ''),
      title: item.title || item.italicTitle || '',
      description: item.description || '',
      projectHref: item.projectHref || '',
    });
    setSelectedFile(null);
    setPreviewUrl(item.src || item.image || '');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onStatusChange({ type: '', text: '' });
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCustomizeBuiltIn = (item) => {
    resetForm();
    setForm({
      year: String(item.year || ''),
      title: item.italicTitle || '',
      description: item.description || '',
      projectHref: item.projectHref || '',
    });
    onStatusChange({
      type: 'success',
      text: `Loaded built-in ${item.year} copy. Upload an image to publish an updated ${item.year} card.`,
    });
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    onStatusChange({ type: '', text: '' });

    const yearTrimmed = form.year.trim();
    if (!/^\d{4}$/.test(yearTrimmed)) {
      onStatusChange({ type: 'error', text: 'Please enter a valid 4-digit year (e.g. 2026).' });
      return;
    }
    if (!form.title.trim()) {
      onStatusChange({ type: 'error', text: 'Milestone headline is required.' });
      return;
    }
    if (!form.description.trim()) {
      onStatusChange({ type: 'error', text: 'Milestone description is required.' });
      return;
    }
    if (!editingItem && !selectedFile) {
      onStatusChange({ type: 'error', text: 'Please choose a milestone image to upload.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        file: selectedFile,
        year: yearTrimmed,
        title: form.title.trim(),
        description: form.description.trim(),
        projectHref: form.projectHref.trim(),
      };

      if (editingItem) {
        await updateTimelineMilestone(editingItem.dbId, payload);
        onStatusChange({ type: 'success', text: `Updated timeline milestone for ${yearTrimmed}.` });
      } else {
        await createTimelineMilestone(payload);
        onStatusChange({
          type: 'success',
          text: `Published ${yearTrimmed} to the Milestones & Heritage timeline.`,
        });
      }
      resetForm();
      await loadMilestones();
    } catch (err) {
      onStatusChange({ type: 'error', text: err.message || 'Could not save milestone.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    onStatusChange({ type: '', text: '' });
    setDeletingId(item.dbId);
    try {
      await deleteTimelineMilestone(item.dbId);
      if (editingItem?.dbId === item.dbId) resetForm();
      onStatusChange({ type: 'success', text: `Removed CMS milestone for ${item.year}.` });
      await loadMilestones();
    } catch (err) {
      onStatusChange({ type: 'error', text: err.message || 'Could not delete milestone.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {endpointMissing && (
        <div className="p-4 sm:p-5 rounded-xl bg-soft border border-accent/30 text-ink text-[13.5px] leading-relaxed">
          <p className="font-semibold text-accent mb-1">
            Backend Timeline Table / Route Needed Before Saving
          </p>
          <p className="text-muted">
            Your running API server returned <code className="px-1.5 py-0.5 rounded bg-white text-ink">404</code> for{' '}
            <code className="px-1.5 py-0.5 rounded bg-white text-ink">/timeline</code>. Run the new{' '}
            <code className="px-1.5 py-0.5 rounded bg-white text-ink">timeline_milestones</code> SQL in Supabase and push{' '}
            <code className="px-1.5 py-0.5 rounded bg-white text-ink">north_star_backend</code> to Render to save new years live.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Add / Edit Milestone Form */}
        <div ref={formCardRef} className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-1">
            <h3 className="text-[20px] font-medium text-ink">
              {editingItem ? `Edit Milestone (${editingItem.year})` : 'Add New Milestone Year'}
            </h3>
            {editingItem && (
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
            Add future years like <strong className="text-ink">2026</strong> or <strong className="text-ink">2027</strong>. New entries sort automatically in the homepage timeline.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="timeline-year" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                  Year *
                </label>
                <input
                  id="timeline-year"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  placeholder="2026"
                  value={form.year}
                  onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value.replace(/[^\d]/g, '').slice(0, 4) }))}
                  className="w-full px-4 py-3 rounded-lg bg-soft/60 border border-line text-ink text-[14.5px] font-mono focus:outline-none focus:border-accent focus:bg-white transition-colors"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="timeline-title" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                  Headline / Title *
                </label>
                <input
                  id="timeline-title"
                  type="text"
                  maxLength={160}
                  required
                  placeholder="e.g. Iconic Sky Residences Launch"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-3 rounded-lg bg-soft/60 border border-line text-ink text-[14.5px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="timeline-description" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink">
                  Description *
                </label>
                <span className="text-[11px] text-muted">{form.description.length}/600</span>
              </div>
              <textarea
                id="timeline-description"
                rows={4}
                maxLength={600}
                required
                placeholder="Write a concise milestone summary shown when visitors expand this year card..."
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg bg-soft/60 border border-line text-ink text-[14px] leading-relaxed focus:outline-none focus:border-accent focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label htmlFor="timeline-project-preset" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                &ldquo;See More&rdquo; Button Link (Optional)
              </label>
              <select
                id="timeline-project-preset"
                value={selectedPresetHref}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    projectHref: val === '__custom__' ? prev.projectHref || '#project/' : val,
                  }));
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-soft/60 border border-line text-ink text-[14px] focus:outline-none focus:border-accent focus:bg-white transition-colors cursor-pointer mb-2"
              >
                <option value="">No &ldquo;See more&rdquo; button</option>
                {PROJECT_LINK_OPTIONS.map((opt) => (
                  <option key={opt.href} value={opt.href}>
                    {opt.label} ({opt.href})
                  </option>
                ))}
                <option value="__custom__">Custom link (#section or https://...)</option>
              </select>

              {selectedPresetHref === '__custom__' && (
                <input
                  type="text"
                  maxLength={240}
                  placeholder="#project/your-project or https://..."
                  value={form.projectHref}
                  onChange={(e) => setForm((prev) => ({ ...prev, projectHref: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-lg bg-soft/60 border border-line text-ink text-[13.5px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
                />
              )}
            </div>

            <div>
              <label htmlFor="timeline-image-input" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                Milestone Image {editingItem ? '(Optional to replace)' : '*'}
              </label>
              <input
                ref={fileInputRef}
                id="timeline-image-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-[13.5px] text-muted file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-[12px] file:font-semibold file:uppercase file:tracking-wider file:bg-soft file:text-ink hover:file:bg-line/70 cursor-pointer"
              />
            </div>

            {previewUrl && (
              <div className="rounded-xl overflow-hidden border border-line bg-soft/40 aspect-[16/9] max-h-[220px]">
                <img src={previewUrl} alt="Milestone preview" className="w-full h-full object-cover" />
              </div>
            )}

            <button
              type="submit"
              disabled={saving || endpointMissing}
              className="w-full px-6 py-3.5 rounded-lg bg-accent hover:bg-[#084E82] text-white text-[12.5px] tracking-[0.18em] uppercase font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingItem ? 'Save Milestone Changes' : 'Publish Milestone Year'}
            </button>
          </form>
        </div>

        {/* Published CMS Timeline Years */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-line">
              <div>
                <h3 className="text-[20px] font-medium text-ink">
                  CMS Timeline Milestones ({cmsMilestones.length})
                </h3>
                <p className="text-[13px] text-muted mt-0.5">
                  Years added here appear automatically on the home timeline alongside built-in milestones.
                </p>
              </div>
              <a
                href="#timeline"
                className="text-[12px] font-semibold text-accent hover:underline"
              >
                Preview on Home Timeline &rarr;
              </a>
            </div>

            {loading ? (
              <p className="text-[14px] text-muted py-10 text-center">Loading CMS milestones...</p>
            ) : cmsMilestones.length === 0 ? (
              <p className="text-[14px] text-muted py-10 text-center">
                No CMS timeline years added yet. Use the form on the left to add 2026, 2027, or any milestone year.
              </p>
            ) : (
              <div className="space-y-4">
                {cmsMilestones.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl border border-line bg-soft/30"
                  >
                    <div className="w-full sm:w-36 aspect-[16/10] sm:aspect-[4/3] rounded-lg overflow-hidden bg-soft shrink-0">
                      <img src={item.src || item.image} alt={item.year} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="px-3 py-0.5 rounded-full bg-soft border border-accent/25 text-accent text-[12px] font-mono font-semibold">
                            {item.year}
                          </span>
                          {item.projectHref && (
                            <span className="text-[11px] text-muted truncate">
                              Link: {item.projectHref}
                            </span>
                          )}
                        </div>
                        <h4 className="text-[16px] font-semibold text-ink mb-1 truncate">
                          {item.title || item.italicTitle}
                        </h4>
                        <p className="text-[13px] text-muted line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          className="px-3.5 py-1.5 rounded-lg bg-soft hover:bg-accent/10 text-accent text-[11.5px] font-semibold uppercase tracking-wider cursor-pointer transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === item.dbId}
                          onClick={() => handleDelete(item)}
                          className="px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11.5px] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === item.dbId ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Built-in Years Reference */}
          <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
            <h4 className="text-[16px] font-medium text-ink mb-1">
              Built-in Heritage Years (2012–2024)
            </h4>
            <p className="text-[13px] text-muted mb-4">
              Built-in milestones stay live automatically. Click &ldquo;Customize&rdquo; on any year to override it with a new CMS entry.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {builtInMilestones.map((item) => {
                const isOverridden = cmsYearSet.has(String(item.year));
                return (
                  <div
                    key={item.year}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-soft/50 border border-line"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[12.5px] font-mono font-semibold text-accent">
                          {item.year}
                        </span>
                        {isOverridden && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-white font-semibold uppercase tracking-wider">
                            Customized
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-ink truncate">{item.italicTitle}</p>
                    </div>
                    {!isOverridden && (
                      <button
                        type="button"
                        onClick={() => handleCustomizeBuiltIn(item)}
                        className="text-[11px] font-semibold uppercase tracking-wider text-accent hover:text-ink shrink-0 cursor-pointer"
                      >
                        Customize
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
