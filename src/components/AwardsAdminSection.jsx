'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { builtInAwards } from '../data/awardsData';
import BuiltInCmsSection from './BuiltInCmsSection';
import InlineDeleteButton from './InlineDeleteButton';
import {
  createAward,
  deleteAward,
  fetchAwards,
  updateAward,
  validateCmsImageFile,
} from '../config/galleryApi';

const INITIAL_FORM = {
  year: String(new Date().getFullYear()),
  title: '',
  recipient: '',
  organization: '',
  file: null,
};

export default function AwardsAdminSection({ onStatusChange }) {
  const [awards, setAwards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendMissing, setBackendMissing] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingAward, setEditingAward] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const fileInputRef = useRef(null);

  const refreshAwards = async () => {
    setLoading(true);
    try {
      const data = await fetchAwards();
      setAwards(data);
      setBackendMissing(false);
    } catch (err) {
      if (err?.status === 404) {
        setBackendMissing(true);
      } else {
        onStatusChange?.({ type: 'error', text: err.message || 'Could not load awards.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchAwards()
      .then((data) => {
        if (active) {
          setAwards(data);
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
    setEditingAward(null);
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
    if (!/^\d{4}$/.test(form.year.trim())) {
      onStatusChange?.({ type: 'error', text: 'Please enter a valid 4-digit year.' });
      return;
    }
    if (!form.title.trim() || !form.recipient.trim() || !form.organization.trim()) {
      onStatusChange?.({ type: 'error', text: 'Title, recipient, and awarding organization are required.' });
      return;
    }
    if (!editingAward && !form.file) {
      onStatusChange?.({ type: 'error', text: 'Please upload an award image (JPG, PNG, or WEBP).' });
      return;
    }

    setSaving(true);
    try {
      if (editingAward) {
        await updateAward(editingAward.dbId, form);
        onStatusChange?.({ type: 'success', text: `Updated award "${form.title}".` });
      } else {
        await createAward(form);
        onStatusChange?.({ type: 'success', text: `Published award "${form.title}" to Awards page.` });
      }
      resetForm();
      await refreshAwards();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not save award.' });
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (award) => {
    setEditingAward(award);
    setForm({
      year: award.year,
      title: award.title,
      recipient: award.recipient,
      organization: award.organization,
      file: null,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDelete = async (award) => {
    setDeletingId(award.dbId);
    try {
      await deleteAward(award.dbId);
      if (editingAward?.dbId === award.dbId) resetForm();
      onStatusChange?.({ type: 'success', text: `Deleted award "${award.title}".` });
      await refreshAwards();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Failed to delete award.' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {backendMissing && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-[13px] text-amber-900">
          Awards API endpoint returned 404. Push the updated backend repository and create the <code>awards</code>{' '}
          table in Supabase to publish new recognitions live.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 shadow-sm self-start">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-[18px] font-medium text-ink">
              {editingAward ? `Edit Award (${editingAward.year})` : 'Add Award / Recognition'}
            </h2>
            {editingAward && (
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
                Year (4 digits) *
              </label>
              <input
                type="text"
                maxLength={4}
                value={form.year}
                onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
                placeholder="2026"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Award Title *
              </label>
              <input
                type="text"
                maxLength={180}
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. Best Sustainable Villa Community"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Recipient / Project *
              </label>
              <input
                type="text"
                maxLength={160}
                value={form.recipient}
                onChange={(e) => setForm((prev) => ({ ...prev, recipient: e.target.value }))}
                placeholder="e.g. Northstar Allura"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Awarding Organization *
              </label>
              <input
                type="text"
                maxLength={160}
                value={form.organization}
                onChange={(e) => setForm((prev) => ({ ...prev, organization: e.target.value }))}
                placeholder="e.g. Times Business Awards"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                {editingAward ? 'Replace Photo (optional)' : 'Certificate / Trophy Photo (JPG, PNG, WEBP) *'}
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
              {saving ? 'Saving...' : editingAward ? 'Update Award' : 'Publish Award'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-line">
            <div>
              <h2 className="text-[18px] font-medium text-ink">CMS Awards ({awards.length})</h2>
              <p className="text-[12px] text-muted mt-0.5">
                Published recognitions appear immediately on the Awards & Recognitions page.
              </p>
            </div>
            <Link href="/awards" className="text-[12px] text-[#0B6FB5] hover:underline">
              Open Awards →
            </Link>
          </div>

          {loading ? (
            <p className="text-[14px] text-muted py-10 text-center">Loading awards...</p>
          ) : awards.length === 0 ? (
            <p className="text-[14px] text-muted py-10 text-center">
              No CMS awards added yet. Manage default awards below.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {awards.map((award) => (
                <div
                  key={award.id}
                  className="rounded-xl border border-line bg-[#F8FAFC] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-slate-200 relative overflow-hidden">
                    <img src={award.image} alt={award.title} className="w-full h-full object-cover" />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#07294A] text-white text-[10px] font-semibold tracking-wider">
                      {award.year}
                    </span>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="text-[14px] font-semibold text-ink leading-snug">{award.title}</h3>
                      <p className="text-[12px] text-[#0B6FB5] mt-1">{award.recipient}</p>
                      <p className="text-[11px] text-muted">{award.organization}</p>
                    </div>
                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-line">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(award)}
                        className="text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[#0B6FB5] cursor-pointer"
                      >
                        Edit
                      </button>
                      <InlineDeleteButton
                        busy={deletingId === award.dbId}
                        onConfirm={() => handleDelete(award)}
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
        module="awards"
        onStatusChange={onStatusChange}
        title="Built-in Awards & Recognitions"
        subtitle="Default awards displayed on #awards. Delete any award to remove it from the website; restore anytime."
        items={builtInAwards.map((award) => ({
          itemKey: String(award.id),
          title: award.title,
          badge: award.year,
          meta: `${award.recipient} · ${award.organization}`,
          image: award.image,
        }))}
      />
    </div>
  );
}
