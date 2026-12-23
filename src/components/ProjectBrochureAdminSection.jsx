'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { projectsData } from '../data/projectsData';
import {
  createProjectMediaItem,
  deleteProjectMediaItem,
  fetchHiddenCmsItems,
  fetchProjectMediaItems,
  hideBuiltInCmsItem,
  restoreBuiltInCmsItem,
  updateProjectMediaItem,
  validateCmsMediaFile,
} from '../config/galleryApi';
import { getDocumentDownloadProps, isPdfAsset } from '../utils/projectMediaHelpers';
import InlineDeleteButton from './InlineDeleteButton';

const PROJECT_LIST = Object.values(projectsData).sort((a, b) =>
  a.name.localeCompare(b.name)
);

const PROJECT_MAP = Object.fromEntries(
  PROJECT_LIST.map((proj) => [proj.id, proj])
);

const STATUS_BADGE_STYLES = {
  custom: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  builtin: 'bg-[#EEF5FB] border-[#0B6FB5]/20 text-[#0B6FB5]',
  hidden: 'bg-amber-50 border-amber-200 text-amber-800',
};

const EMPTY_FORM = {
  projectId: PROJECT_LIST[0]?.id || '',
  title: '',
  mediaUrl: '',
  file: null,
  replaceExisting: true,
};

function isValidBrochureUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return true;
  if (value.startsWith('/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function fetchBrochureSnapshot() {
  let hiddenMissing = false;
  const [mediaRows, hiddenRows] = await Promise.all([
    fetchProjectMediaItems('', 'brochure'),
    fetchHiddenCmsItems('project-media').catch((err) => {
      if (err?.status === 404) {
        hiddenMissing = true;
        return [];
      }
      throw err;
    }),
  ]);
  return {
    mediaRows: mediaRows || [],
    hiddenRows: hiddenRows || [],
    hiddenMissing,
  };
}

export default function ProjectBrochureAdminSection({ onStatusChange }) {
  const [cmsBrochures, setCmsBrochures] = useState([]);
  const [hiddenRecords, setHiddenRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [busyBuiltInKey, setBusyBuiltInKey] = useState('');
  const [busyRestoreId, setBusyRestoreId] = useState(null);
  const [hiddenEndpointMissing, setHiddenEndpointMissing] = useState(false);

  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedFileLabel, setSelectedFileLabel] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fileInputRef = useRef(null);
  const formCardRef = useRef(null);

  const statusCallbackRef = useRef(onStatusChange);
  useEffect(() => {
    statusCallbackRef.current = onStatusChange;
  }, [onStatusChange]);

  const loadData = useCallback(async () => {
    try {
      const snapshot = await fetchBrochureSnapshot();
      setCmsBrochures(snapshot.mediaRows);
      setHiddenRecords(snapshot.hiddenRows);
      if (snapshot.hiddenMissing) setHiddenEndpointMissing(true);
    } catch (err) {
      statusCallbackRef.current?.({
        type: 'error',
        text: err.message || 'Could not load project brochures.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchBrochureSnapshot()
      .then((snapshot) => {
        if (!active) return;
        setCmsBrochures(snapshot.mediaRows);
        setHiddenRecords(snapshot.hiddenRows);
        if (snapshot.hiddenMissing) setHiddenEndpointMissing(true);
      })
      .catch((err) => {
        if (!active) return;
        statusCallbackRef.current?.({
          type: 'error',
          text: err.message || 'Could not load project brochures.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const cmsByProject = useMemo(() => {
    const map = {};
    for (const item of cmsBrochures) {
      if (!map[item.projectId]) map[item.projectId] = [];
      map[item.projectId].push(item);
    }
    return map;
  }, [cmsBrochures]);

  const hiddenByKey = useMemo(() => {
    return new Map((hiddenRecords || []).map((rec) => [String(rec.itemKey), rec]));
  }, [hiddenRecords]);

  const projectRows = useMemo(() => {
    return PROJECT_LIST.map((proj) => {
      const cmsItems = cmsByProject[proj.id] || [];
      const builtInKey = `${proj.id}::brochure`;
      const hasBuiltIn = Boolean(proj.brochureUrl && proj.brochureUrl !== '#');
      const hiddenRec = hiddenByKey.get(builtInKey) || null;
      const builtInVisible = hasBuiltIn && !hiddenRec;

      const status =
        cmsItems.length > 0 ? 'custom' : builtInVisible ? 'builtin' : 'hidden';

      return {
        project: proj,
        cmsItems,
        builtInKey,
        hasBuiltIn,
        hiddenRec,
        builtInVisible,
        status,
      };
    });
  }, [cmsByProject, hiddenByKey]);

  const filteredProjectRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projectRows.filter((row) => {
      if (filterStatus !== 'all' && row.status !== filterStatus) return false;
      if (!q) return true;
      const searchable = `${row.project.name} ${row.project.location || ''} ${row.project.type || ''} ${row.cmsItems.map((c) => c.title || '').join(' ')}`.toLowerCase();
      return searchable.includes(q);
    });
  }, [projectRows, filterStatus, searchQuery]);

  const selectedProjectRow = useMemo(
    () => projectRows.find((r) => r.project.id === form.projectId) || projectRows[0] || null,
    [projectRows, form.projectId]
  );

  const resetForm = (keepProjectId = true) => {
    setEditingItem(null);
    setForm((prev) => ({
      ...EMPTY_FORM,
      projectId: keepProjectId ? prev.projectId || PROJECT_LIST[0]?.id || '' : PROJECT_LIST[0]?.id || '',
    }));
    setSelectedFileLabel('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const focusFormForProject = (projectId) => {
    setEditingItem(null);
    setForm({
      projectId,
      title: '',
      mediaUrl: '',
      file: null,
      replaceExisting: true,
    });
    setSelectedFileLabel('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onStatusChange?.({ type: '', text: '' });
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleEditCmsItem = (item) => {
    setEditingItem(item);
    setForm({
      projectId: item.projectId,
      title: item.title || '',
      mediaUrl: item.mimeType === 'link/external' ? item.url || '' : '',
      file: null,
      replaceExisting: false,
    });
    setSelectedFileLabel('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onStatusChange?.({ type: '', text: '' });
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateCmsMediaFile(file, { allowPdf: true });
    if (err) {
      onStatusChange?.({ type: 'error', text: err });
      e.target.value = '';
      return;
    }
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    setForm((prev) => ({ ...prev, file }));
    setSelectedFileLabel(`${file.name} (${sizeMb} MB)`);
    onStatusChange?.({ type: '', text: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    onStatusChange?.({ type: '', text: '' });

    if (!form.projectId) {
      onStatusChange?.({ type: 'error', text: 'Please select a project.' });
      return;
    }

    const trimmedUrl = form.mediaUrl.trim();
    if (trimmedUrl && !isValidBrochureUrl(trimmedUrl)) {
      onStatusChange?.({
        type: 'error',
        text: 'Please enter a valid brochure link starting with https://, http://, or /.',
      });
      return;
    }

    if (!editingItem && !form.file && !trimmedUrl) {
      onStatusChange?.({
        type: 'error',
        text: 'Please upload a PDF/Image brochure file or paste a brochure link.',
      });
      return;
    }

    const projectName = PROJECT_MAP[form.projectId]?.name || form.projectId;
    const defaultTitle = `${PROJECT_MAP[form.projectId]?.shortName || projectName} Brochure`;

    setSaving(true);
    try {
      if (editingItem) {
        const wasExternalLink = editingItem.mimeType === 'link/external';
        if (wasExternalLink && !form.file && !trimmedUrl) {
          onStatusChange?.({
            type: 'error',
            text: 'Please upload a file or keep a valid brochure link.',
          });
          setSaving(false);
          return;
        }
        await updateProjectMediaItem(editingItem.dbId, {
          projectId: form.projectId,
          section: 'brochure',
          title: form.title.trim() || defaultTitle,
          mediaUrl: trimmedUrl,
          file: form.file,
          sortOrder: editingItem.sortOrder ?? 0,
        });
        resetForm(true);
        await loadData();
        onStatusChange?.({
          type: 'success',
          text: `Brochure updated for ${projectName}. Changes are live on the project page.`,
        });
        return;
      }

      const previousCms = cmsByProject[form.projectId] || [];
      const builtInKey = `${form.projectId}::brochure`;
      const builtInHiddenRec = hiddenByKey.get(builtInKey);
      const hasBuiltIn = Boolean(
        PROJECT_MAP[form.projectId]?.brochureUrl && PROJECT_MAP[form.projectId]?.brochureUrl !== '#'
      );

      // Create the new brochure first so an upload error never leaves the project empty
      const created = await createProjectMediaItem({
        projectId: form.projectId,
        section: 'brochure',
        title: form.title.trim() || defaultTitle,
        mediaUrl: trimmedUrl,
        file: form.file,
        sortOrder: 0,
      });

      const cleanupWarnings = [];
      if (form.replaceExisting) {
        for (const oldItem of previousCms) {
          if (String(oldItem.dbId) === String(created?.dbId)) continue;
          try {
            await deleteProjectMediaItem(oldItem.dbId);
          } catch {
            cleanupWarnings.push(`old CMS brochure "${oldItem.title || 'Untitled'}"`);
          }
        }
        if (hasBuiltIn && !builtInHiddenRec) {
          try {
            await hideBuiltInCmsItem('project-media', builtInKey);
          } catch {
            cleanupWarnings.push('built-in default brochure');
          }
        }
      }

      resetForm(true);
      await loadData();

      if (cleanupWarnings.length > 0) {
        onStatusChange?.({
          type: 'success',
          text: `New brochure uploaded for ${projectName}. Note: could not auto-remove ${cleanupWarnings.join(' and ')} — you can remove it from the list on the right.`,
        });
      } else {
        onStatusChange?.({
          type: 'success',
          text: `${form.replaceExisting ? 'Brochure replaced' : 'Brochure added'} live for ${projectName}.`,
        });
      }
    } catch (err) {
      onStatusChange?.({
        type: 'error',
        text: err.message || 'Could not save project brochure.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCms = async (item) => {
    setDeletingId(item.dbId);
    onStatusChange?.({ type: '', text: '' });
    try {
      await deleteProjectMediaItem(item.dbId);
      if (editingItem?.dbId === item.dbId) resetForm(true);
      await loadData();
      const projName = PROJECT_MAP[item.projectId]?.name || item.projectId;
      onStatusChange?.({
        type: 'success',
        text: `Deleted CMS brochure for ${projName}.`,
      });
    } catch (err) {
      onStatusChange?.({
        type: 'error',
        text: err.message || 'Could not delete CMS brochure.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleHideBuiltIn = async (row) => {
    setBusyBuiltInKey(row.builtInKey);
    onStatusChange?.({ type: '', text: '' });
    try {
      await hideBuiltInCmsItem('project-media', row.builtInKey);
      setHiddenEndpointMissing(false);
      await loadData();
      onStatusChange?.({
        type: 'success',
        text: `Hid built-in brochure for ${row.project.name}. You can restore it anytime.`,
      });
    } catch (err) {
      onStatusChange?.({
        type: 'error',
        text: err.message || 'Could not hide built-in brochure.',
      });
    } finally {
      setBusyBuiltInKey('');
    }
  };

  const handleRestoreBuiltIn = async (row) => {
    if (!row.hiddenRec) return;
    setBusyRestoreId(row.hiddenRec.dbId);
    onStatusChange?.({ type: '', text: '' });
    try {
      await restoreBuiltInCmsItem(row.hiddenRec.dbId);
      await loadData();
      onStatusChange?.({
        type: 'success',
        text: `Restored built-in brochure for ${row.project.name}.`,
      });
    } catch (err) {
      onStatusChange?.({
        type: 'error',
        text: err.message || 'Could not restore built-in brochure.',
      });
    } finally {
      setBusyRestoreId(null);
    }
  };

  const customCount = projectRows.filter((r) => r.status === 'custom').length;
  const builtInCount = projectRows.filter((r) => r.status === 'builtin').length;
  const hiddenCount = projectRows.filter((r) => r.status === 'hidden').length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Card: Upload / Replace Brochure Form */}
      <div
        ref={formCardRef}
        className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-[18px] font-medium text-ink">
            {editingItem ? 'Edit CMS Brochure' : 'Change Project Brochure'}
          </h2>
          {editingItem && (
            <button
              type="button"
              onClick={() => resetForm(true)}
              className="text-[11px] uppercase tracking-wider text-accent hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-muted mb-1.5">
              Project *
            </label>
            <select
              required
              value={form.projectId}
              onChange={(e) => setForm((prev) => ({ ...prev, projectId: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
            >
              {projectRows.map(({ project, status }) => (
                <option key={project.id} value={project.id}>
                  {project.name} (
                  {status === 'custom'
                    ? 'CMS Custom'
                    : status === 'builtin'
                      ? 'Built-in Default'
                      : 'Hidden'}
                  )
                </option>
              ))}
            </select>
          </div>

          {selectedProjectRow && !editingItem && (
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-line text-[12px] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="uppercase tracking-[0.14em] text-[10.5px] font-semibold text-muted">
                  Currently Live Brochure
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase tracking-wider ${
                    STATUS_BADGE_STYLES[selectedProjectRow.status]
                  }`}
                >
                  {selectedProjectRow.status === 'custom'
                    ? 'CMS Custom'
                    : selectedProjectRow.status === 'builtin'
                      ? 'Built-in PDF'
                      : 'Hidden'}
                </span>
              </div>

              {selectedProjectRow.cmsItems.length > 0 ? (
                selectedProjectRow.cmsItems.map((c) => (
                  <div key={c.dbId} className="flex items-center justify-between gap-2 text-ink">
                    <span className="truncate font-medium">
                      {c.title || `${selectedProjectRow.project.name} Brochure`}
                    </span>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent hover:underline shrink-0 text-[11px] font-medium"
                    >
                      Open
                    </a>
                  </div>
                ))
              ) : selectedProjectRow.builtInVisible ? (
                <div className="flex items-center justify-between gap-2 text-ink">
                  <span className="truncate font-medium">
                    {selectedProjectRow.project.brochureUrl}
                  </span>
                  <a
                    href={selectedProjectRow.project.brochureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline shrink-0 text-[11px] font-medium"
                  >
                    Open
                  </a>
                </div>
              ) : (
                <p className="text-muted">
                  No brochure active — visitors currently see &ldquo;Request Brochure via Email&rdquo;.
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-muted mb-1.5">
              Brochure Title (Optional)
            </label>
            <input
              type="text"
              maxLength={140}
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder={`e.g. ${selectedProjectRow?.project.shortName || 'Project'} Official Brochure 2026`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-muted mb-1.5">
              Upload Brochure File (PDF / Image, max 15 MB) {editingItem ? '(Optional)' : ''}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              className="w-full text-[13px] text-muted file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-[12px] file:font-semibold file:bg-soft file:text-accent hover:file:bg-accent/10 cursor-pointer"
            />
            {selectedFileLabel && (
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <p className="text-[12px] text-emerald-700 font-medium truncate">
                  Selected: {selectedFileLabel}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({ ...prev, file: null }));
                    setSelectedFileLabel('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="text-[11px] uppercase tracking-wider text-muted hover:text-red-600 shrink-0 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
            {editingItem && editingItem.mimeType !== 'link/external' && !selectedFileLabel && (
              <p className="mt-1.5 text-[11.5px] text-muted">
                Leave blank to keep the existing uploaded file, or pick a new PDF/Image to replace it.
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-muted mb-1.5">
              Or Paste External Brochure Link
            </label>
            <input
              type="url"
              value={form.mediaUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, mediaUrl: e.target.value }))}
              placeholder="https://drive.google.com/... or https://.../brochure.pdf"
              className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
            />
            <p className="mt-1 text-[11px] text-muted leading-relaxed">
              For PDFs larger than 15 MB, upload the PDF to Google Drive or cloud storage and paste the public link above.
            </p>
          </div>

          {!editingItem && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-soft/70 border border-line cursor-pointer">
              <input
                type="checkbox"
                checked={form.replaceExisting}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, replaceExisting: e.target.checked }))
                }
                className="mt-0.5 rounded border-line text-accent focus:ring-accent cursor-pointer"
              />
              <span className="text-[12.5px] text-ink leading-snug">
                <strong className="font-semibold block">
                  Replace existing brochure (recommended)
                </strong>
                <span className="text-[11.5px] text-muted">
                  Hides the old built-in brochure and replaces previous CMS uploads so visitors see only this brochure. Uncheck to add as an extra brochure option.
                </span>
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-full bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-medium hover:bg-accent transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving
              ? 'Saving Brochure...'
              : editingItem
                ? 'Save Brochure Changes'
                : form.replaceExisting
                  ? 'Upload & Replace Brochure'
                  : 'Add Brochure Option'}
          </button>
        </form>
      </div>

      {/* Right Card: All 13 Projects Brochure Directory */}
      <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
          <div>
            <h2 className="text-[18px] font-medium text-ink">
              All Project Brochures ({PROJECT_LIST.length})
            </h2>
            <p className="text-[12px] text-muted mt-0.5">
              Changes appear immediately in each project&apos;s Download Brochure buttons and Experience &rarr; Brochure tab.
            </p>
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search project..."
            className="w-full sm:w-48 px-3.5 py-1.5 rounded-full border border-line bg-[#F8FAFC] text-[12.5px] text-ink focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All (${projectRows.length})` },
            { id: 'custom', label: `CMS Custom (${customCount})` },
            { id: 'builtin', label: `Built-in Default (${builtInCount})` },
            { id: 'hidden', label: `Hidden (${hiddenCount})` },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterStatus(pill.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                filterStatus === pill.id
                  ? 'bg-ink text-white'
                  : 'bg-[#F8FAFC] text-muted border border-line hover:text-ink'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {hiddenEndpointMissing && (
          <div className="p-3.5 rounded-xl bg-soft border border-accent/25 text-[12px] text-muted">
            <span className="font-semibold text-accent">Note:</span> The backend{' '}
            <code className="px-1 py-0.5 rounded bg-white text-ink">/hidden-items</code>{' '}
            route returned 404, so hiding built-in default brochures is disabled; new CMS brochures still appear first.
          </div>
        )}

        {loading ? (
          <p className="text-[14px] text-muted py-10 text-center">Loading project brochures...</p>
        ) : filteredProjectRows.length === 0 ? (
          <p className="text-[14px] text-muted py-10 text-center">
            No projects match that filter.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredProjectRows.map((row) => {
              const { project, cmsItems, hasBuiltIn, hiddenRec, builtInVisible, status } = row;
              return (
                <div
                  key={project.id}
                  className="rounded-xl border border-line bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-semibold text-ink">{project.name}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase tracking-wider ${STATUS_BADGE_STYLES[status]}`}
                        >
                          {status === 'custom'
                            ? 'CMS Custom'
                            : status === 'builtin'
                              ? 'Built-in Default'
                              : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-muted mt-0.5">
                        {project.category} &middot; {project.location}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <a
                        href={`/project/${project.id}?tab=brochure`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] uppercase tracking-wider font-semibold text-muted hover:text-accent"
                      >
                        View Live &rarr;
                      </a>
                      <button
                        type="button"
                        onClick={() => focusFormForProject(project.id)}
                        className="px-3 py-1.5 rounded-full bg-white border border-line hover:border-accent text-[11px] font-semibold uppercase tracking-wider text-accent transition-colors cursor-pointer"
                      >
                        Change Brochure
                      </button>
                    </div>
                  </div>

                  {/* Active CMS brochures for this project */}
                  {cmsItems.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-line/70">
                      {cmsItems.map((item) => {
                        const isPdf = isPdfAsset(item.url, item.mimeType);
                        const isExtLink = item.mimeType === 'link/external';
                        const dlProps = getDocumentDownloadProps(
                          item.url,
                          item.title || project.name,
                          isExtLink,
                          isPdf
                        );
                        return (
                          <div
                            key={item.dbId}
                            className="rounded-lg bg-white border border-emerald-200/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold uppercase tracking-wider shrink-0">
                                  {isPdf ? 'PDF' : isExtLink ? 'External Link' : 'Image'}
                                </span>
                                <p className="text-[13px] font-medium text-ink truncate">
                                  {item.title || `${project.shortName || project.name} Brochure`}
                                </p>
                              </div>
                              <p className="text-[11px] text-muted truncate mt-0.5">{item.url}</p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <a
                                href={dlProps.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] uppercase tracking-wider text-muted hover:text-accent font-medium"
                              >
                                Preview
                              </a>
                              <button
                                type="button"
                                onClick={() => handleEditCmsItem(item)}
                                className="text-[11px] uppercase tracking-wider text-accent hover:underline font-medium cursor-pointer"
                              >
                                Edit
                              </button>
                              <InlineDeleteButton
                                busy={deletingId === item.dbId}
                                onConfirm={() => handleDeleteCms(item)}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Built-in Brochure Row */}
                  {hasBuiltIn && (
                    <div className="rounded-lg bg-white border border-line px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-medium text-ink truncate">
                          Built-in PDF:{' '}
                          <span className="font-normal text-muted">{project.brochureUrl}</span>
                        </p>
                        {!builtInVisible && (
                          <p className="text-[11px] text-amber-700">
                            Hidden on live site
                            {cmsItems.length > 0 ? ' (replaced by CMS brochure above)' : ''}.
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <a
                          href={project.brochureUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] uppercase tracking-wider text-muted hover:text-accent font-medium"
                        >
                          Open
                        </a>
                        {builtInVisible ? (
                          <InlineDeleteButton
                            label="Hide Default"
                            busy={busyBuiltInKey === row.builtInKey}
                            onConfirm={() => handleHideBuiltIn(row)}
                          />
                        ) : (
                          <button
                            type="button"
                            disabled={busyRestoreId === hiddenRec?.dbId}
                            onClick={() => handleRestoreBuiltIn(row)}
                            className="text-[11px] uppercase tracking-wider text-emerald-700 font-semibold hover:underline cursor-pointer disabled:opacity-60"
                          >
                            {busyRestoreId === hiddenRec?.dbId ? 'Restoring...' : 'Restore Default'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
