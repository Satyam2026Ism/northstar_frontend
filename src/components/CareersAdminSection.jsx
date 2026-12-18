'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import BuiltInCmsSection from './BuiltInCmsSection';
import InlineDeleteButton from './InlineDeleteButton';
import {
  CAREER_DEPARTMENT_OPTIONS,
  CAREER_EMPLOYMENT_TYPES,
  CAREER_EXPERIENCE_OPTIONS,
  builtInOpenings,
} from '../data/careersData';
import {
  createCareerOpening,
  deleteCareerOpening,
  fetchCareerOpenings,
  updateCareerOpening,
} from '../config/galleryApi';

const INITIAL_FORM = {
  title: '',
  dept: CAREER_DEPARTMENT_OPTIONS[3] || 'Engineering',
  location: 'Hyderabad',
  experience: CAREER_EXPERIENCE_OPTIONS[2] || '3–5 Years',
  type: CAREER_EMPLOYMENT_TYPES[0] || 'Full-Time',
  description: '',
  isActive: true,
};

export default function CareersAdminSection({ onStatusChange }) {
  const [openings, setOpenings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendMissing, setBackendMissing] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingJob, setEditingJob] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const refreshOpenings = async () => {
    setLoading(true);
    try {
      const data = await fetchCareerOpenings(false);
      setOpenings(data);
      setBackendMissing(false);
    } catch (err) {
      if (err?.status === 404) {
        setBackendMissing(true);
      } else {
        onStatusChange?.({ type: 'error', text: err.message || 'Could not load career openings.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchCareerOpenings(false)
      .then((data) => {
        if (active) {
          setOpenings(data);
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
    setEditingJob(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      onStatusChange?.({ type: 'error', text: 'Role title and description are required.' });
      return;
    }

    setSaving(true);
    try {
      if (editingJob) {
        await updateCareerOpening(editingJob.dbId, form);
        onStatusChange?.({ type: 'success', text: `Updated opening "${form.title}".` });
      } else {
        await createCareerOpening(form);
        onStatusChange?.({ type: 'success', text: `Published opening "${form.title}" to Careers page.` });
      }
      resetForm();
      await refreshOpenings();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not save career opening.' });
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (job) => {
    setEditingJob(job);
    setForm({
      title: job.title,
      dept: job.dept,
      location: job.location,
      experience: job.experience,
      type: job.type || 'Full-Time',
      description: job.description,
      isActive: job.isActive !== false,
    });
  };

  const handleToggleActive = async (job) => {
    setBusyId(job.dbId);
    try {
      const nextActive = !job.isActive;
      await updateCareerOpening(job.dbId, { isActive: nextActive });
      onStatusChange?.({
        type: 'success',
        text: `"${job.title}" is now ${nextActive ? 'active on the Careers page' : 'paused (hidden from public)'}.`,
      });
      await refreshOpenings();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Failed to update job status.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (job) => {
    setBusyId(job.dbId);
    try {
      await deleteCareerOpening(job.dbId);
      if (editingJob?.dbId === job.dbId) resetForm();
      onStatusChange?.({ type: 'success', text: `Deleted opening "${job.title}".` });
      await refreshOpenings();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Failed to delete career opening.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      {backendMissing && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-[13px] text-amber-900">
          Careers API endpoint returned 404. Push the updated backend repository and create the{' '}
          <code>career_openings</code> table in Supabase to manage openings live.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 shadow-sm self-start">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-[18px] font-medium text-ink">
              {editingJob ? `Edit Opening` : 'Add New Job Opening'}
            </h2>
            {editingJob && (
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
                Role Title *
              </label>
              <input
                type="text"
                maxLength={140}
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. Assistant Manager – Sales"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Department *
                </label>
                <select
                  value={form.dept}
                  onChange={(e) => setForm((prev) => ({ ...prev, dept: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                >
                  {CAREER_DEPARTMENT_OPTIONS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Employment Type
                </label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                >
                  {CAREER_EMPLOYMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Location *
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={form.location}
                  onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                  placeholder="e.g. Hyderabad / Vizag"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Experience *
                </label>
                <input
                  type="text"
                  maxLength={60}
                  list="career-exp-options"
                  value={form.experience}
                  onChange={(e) => setForm((prev) => ({ ...prev, experience: e.target.value }))}
                  placeholder="e.g. 3–5 Years"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                  required
                />
                <datalist id="career-exp-options">
                  {CAREER_EXPERIENCE_OPTIONS.map((exp) => (
                    <option key={exp} value={exp} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Role Description *
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Key responsibilities, site scope, and candidate requirements..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <label className="flex items-center gap-2.5 text-[13px] text-ink cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                className="w-4 h-4 accent-[#0B6FB5] rounded"
              />
              Publish immediately on public Careers page
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-full bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-medium hover:bg-accent transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingJob ? 'Update Opening' : 'Publish Job Opening'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-line">
            <div>
              <h2 className="text-[18px] font-medium text-ink">CMS Career Openings ({openings.length})</h2>
              <p className="text-[12px] text-muted mt-0.5">
                Active roles appear first on the Careers page alongside built-in openings.
              </p>
            </div>
            <Link href="/careers" className="text-[12px] text-[#0B6FB5] hover:underline">
              Open Careers →
            </Link>
          </div>

          {loading ? (
            <p className="text-[14px] text-muted py-10 text-center">Loading career openings...</p>
          ) : openings.length === 0 ? (
            <p className="text-[14px] text-muted py-10 text-center">
              No CMS job openings created yet. Default openings can be deleted or restored below.
            </p>
          ) : (
            <div className="space-y-3">
              {openings.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl border border-line bg-[#F8FAFC] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EEF5FB] text-[#0B6FB5] text-[10px] font-semibold uppercase tracking-[0.14em]">
                          {job.dept}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.12em] ${
                            job.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {job.isActive ? 'Active' : 'Paused'}
                        </span>
                        <span className="text-[11px] text-muted">{job.type}</span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-ink">{job.title}</h3>
                      <p className="text-[12px] text-muted">
                        {job.location} &middot; {job.experience}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === job.dbId}
                        onClick={() => handleToggleActive(job)}
                        className="text-[11px] uppercase tracking-[0.12em] text-[#0B6FB5] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {job.isActive ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(job)}
                        className="text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[#0B6FB5] cursor-pointer"
                      >
                        Edit
                      </button>
                      <InlineDeleteButton
                        busy={busyId === job.dbId}
                        onConfirm={() => handleDelete(job)}
                      />
                    </div>
                  </div>
                  <p className="text-[13px] text-ink/80 leading-relaxed">{job.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BuiltInCmsSection
        module="careers"
        onStatusChange={onStatusChange}
        title="Built-in Career Openings"
        subtitle="Default job openings live on #careers. Delete any closed position to remove it from the website; restore anytime."
        items={builtInOpenings.map((job) => ({
          itemKey: String(job.id),
          title: job.title,
          badge: job.dept,
          meta: `${job.location} · ${job.experience} · ${job.type}`,
        }))}
      />
    </div>
  );
}
