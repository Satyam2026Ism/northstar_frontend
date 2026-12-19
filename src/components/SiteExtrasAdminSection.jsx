'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { builtInFaqs } from '../data/faqsData';
import BuiltInCmsSection from './BuiltInCmsSection';
import InlineDeleteButton from './InlineDeleteButton';
import {
  createFaq,
  createUpcomingProject,
  deleteFaq,
  deleteUpcomingProject,
  fetchFaqs,
  fetchUpcomingProjects,
  updateFaq,
  updateUpcomingProject,
} from '../config/galleryApi';

const INITIAL_UPCOMING = {
  city: 'Hyderabad',
  name: '',
  href: '#coming-soon',
  sortOrder: 0,
};

const INITIAL_FAQ = {
  q: '',
  a: '',
  sortOrder: 0,
};

export default function SiteExtrasAdminSection({ onStatusChange }) {
  const [upcomingList, setUpcomingList] = useState([]);
  const [faqsList, setFaqsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendMissing, setBackendMissing] = useState(false);

  const [upcomingForm, setUpcomingForm] = useState(INITIAL_UPCOMING);
  const [editingUpcoming, setEditingUpcoming] = useState(null);
  const [savingUpcoming, setSavingUpcoming] = useState(false);

  const [faqForm, setFaqForm] = useState(INITIAL_FAQ);
  const [editingFaq, setEditingFaq] = useState(null);
  const [savingFaq, setSavingFaq] = useState(false);

  const [busyKey, setBusyKey] = useState('');

  const refreshExtras = async () => {
    setLoading(true);
    try {
      const [upData, faqData] = await Promise.all([fetchUpcomingProjects(), fetchFaqs()]);
      setUpcomingList(upData);
      setFaqsList(faqData);
      setBackendMissing(false);
    } catch (err) {
      if (err?.status === 404) {
        setBackendMissing(true);
      } else {
        onStatusChange?.({ type: 'error', text: err.message || 'Could not load Upcoming Projects & FAQs.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([fetchUpcomingProjects(), fetchFaqs()])
      .then(([upData, faqData]) => {
        if (active) {
          setUpcomingList(upData);
          setFaqsList(faqData);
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

  const resetUpcoming = () => {
    setUpcomingForm(INITIAL_UPCOMING);
    setEditingUpcoming(null);
  };

  const resetFaq = () => {
    setFaqForm(INITIAL_FAQ);
    setEditingFaq(null);
  };

  const handleUpcomingSubmit = async (e) => {
    e.preventDefault();
    if (!upcomingForm.name.trim()) {
      onStatusChange?.({ type: 'error', text: 'Upcoming project name is required.' });
      return;
    }
    setSavingUpcoming(true);
    try {
      if (editingUpcoming) {
        await updateUpcomingProject(editingUpcoming.dbId, upcomingForm);
        onStatusChange?.({ type: 'success', text: `Updated upcoming project "${upcomingForm.name}".` });
      } else {
        await createUpcomingProject(upcomingForm);
        onStatusChange?.({ type: 'success', text: `Added "${upcomingForm.name}" to ${upcomingForm.city} Upcoming menu.` });
      }
      resetUpcoming();
      await refreshExtras();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not save upcoming project.' });
    } finally {
      setSavingUpcoming(false);
    }
  };

  const handleDeleteUpcoming = async (proj) => {
    setBusyKey(proj.id);
    try {
      await deleteUpcomingProject(proj.dbId);
      if (editingUpcoming?.dbId === proj.dbId) resetUpcoming();
      onStatusChange?.({ type: 'success', text: `Removed "${proj.name}".` });
      await refreshExtras();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not delete upcoming project.' });
    } finally {
      setBusyKey('');
    }
  };

  const handleFaqSubmit = async (e) => {
    e.preventDefault();
    if (!faqForm.q.trim() || !faqForm.a.trim()) {
      onStatusChange?.({ type: 'error', text: 'Both question and answer are required.' });
      return;
    }
    setSavingFaq(true);
    try {
      if (editingFaq) {
        await updateFaq(editingFaq.dbId, faqForm);
        onStatusChange?.({ type: 'success', text: 'Updated FAQ entry.' });
      } else {
        await createFaq(faqForm);
        onStatusChange?.({ type: 'success', text: 'Published new FAQ to About Company page.' });
      }
      resetFaq();
      await refreshExtras();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not save FAQ.' });
    } finally {
      setSavingFaq(false);
    }
  };

  const handleDeleteFaq = async (faq) => {
    setBusyKey(faq.id);
    try {
      await deleteFaq(faq.dbId);
      if (editingFaq?.dbId === faq.dbId) resetFaq();
      onStatusChange?.({ type: 'success', text: 'Deleted FAQ entry.' });
      await refreshExtras();
    } catch (err) {
      onStatusChange?.({ type: 'error', text: err.message || 'Could not delete FAQ.' });
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-10">
      {backendMissing && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-[13px] text-amber-900">
          Upcoming Projects &amp; FAQs endpoints returned 404. Push the updated backend repository and create the{' '}
          <code>upcoming_projects</code> and <code>faqs</code> tables in Supabase to manage them live.
        </div>
      )}

      {/* ── Section A: Header Upcoming Projects Dropdown ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 shadow-sm self-start">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-[18px] font-medium text-ink">
              {editingUpcoming ? 'Edit Upcoming Project' : 'Add Upcoming Project (Header Menu)'}
            </h2>
            {editingUpcoming && (
              <button
                type="button"
                onClick={resetUpcoming}
                className="text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleUpcomingSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  City *
                </label>
                <select
                  value={upcomingForm.city}
                  onChange={(e) => setUpcomingForm((prev) => ({ ...prev, city: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                >
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Visakhapatnam">Visakhapatnam</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                  Order
                </label>
                <input
                  type="number"
                  value={upcomingForm.sortOrder}
                  onChange={(e) => setUpcomingForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) || 0 }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Project Name *
              </label>
              <input
                type="text"
                maxLength={120}
                value={upcomingForm.name}
                onChange={(e) => setUpcomingForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Northstar Mango Grove"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Destination Link
              </label>
              <input
                type="text"
                maxLength={240}
                value={upcomingForm.href}
                onChange={(e) => setUpcomingForm((prev) => ({ ...prev, href: e.target.value }))}
                placeholder="#coming-soon or #project/sanctuary"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <button
              type="submit"
              disabled={savingUpcoming}
              className="w-full py-3 rounded-full bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-medium hover:bg-accent transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingUpcoming ? 'Saving...' : editingUpcoming ? 'Update Upcoming Project' : 'Add Upcoming Project'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 shadow-sm">
          <div className="mb-5 pb-4 border-b border-line">
            <h2 className="text-[18px] font-medium text-ink">
              Header &ldquo;Upcoming Projects&rdquo; Links ({upcomingList.length})
            </h2>
            <p className="text-[12px] text-muted mt-0.5">
              Appears inside Header &rarr; Projects &rarr; Hyderabad / Vizag &rarr; Upcoming Projects.
            </p>
          </div>

          {loading ? (
            <p className="text-[14px] text-muted py-8 text-center">Loading upcoming projects...</p>
          ) : upcomingList.length === 0 ? (
            <p className="text-[14px] text-muted py-8 text-center">
              No upcoming projects added yet (menu currently displays &ldquo;Announcing Soon&rdquo;).
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingList.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-xl border border-line bg-[#F8FAFC] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EEF5FB] text-[#0B6FB5] text-[10px] font-semibold uppercase tracking-wider">
                        {proj.city}
                      </span>
                      <span className="text-[14px] font-semibold text-ink">{proj.name}</span>
                    </div>
                    <p className="text-[12px] text-muted">
                      Link: <code>{proj.href}</code> &middot; Order: {proj.sortOrder}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUpcoming(proj);
                        setUpcomingForm({
                          city: proj.city,
                          name: proj.name,
                          href: proj.href || '#coming-soon',
                          sortOrder: proj.sortOrder ?? 0,
                        });
                      }}
                      className="text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[#0B6FB5] cursor-pointer"
                    >
                      Edit
                    </button>
                    <InlineDeleteButton
                      busy={busyKey === proj.id}
                      onConfirm={() => handleDeleteUpcoming(proj)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Section B: Company FAQs ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 shadow-sm self-start">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-[18px] font-medium text-ink">
              {editingFaq ? 'Edit Company FAQ' : 'Add Company FAQ'}
            </h2>
            {editingFaq && (
              <button
                type="button"
                onClick={resetFaq}
                className="text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleFaqSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Question *
              </label>
              <input
                type="text"
                maxLength={260}
                value={faqForm.q}
                onChange={(e) => setFaqForm((prev) => ({ ...prev, q: e.target.value }))}
                placeholder="e.g. Are NRI homebuyers eligible for bank loans?"
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[14px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Answer *
              </label>
              <textarea
                rows={4}
                maxLength={1500}
                value={faqForm.a}
                onChange={(e) => setFaqForm((prev) => ({ ...prev, a: e.target.value }))}
                placeholder="Clear, accurate answer for homebuyers..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-muted font-medium mb-1.5">
                Sort Order
              </label>
              <input
                type="number"
                value={faqForm.sortOrder}
                onChange={(e) => setFaqForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) || 0 }))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-[#F8FAFC] text-[13px] text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <button
              type="submit"
              disabled={savingFaq}
              className="w-full py-3 rounded-full bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-medium hover:bg-accent transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingFaq ? 'Saving...' : editingFaq ? 'Update FAQ' : 'Publish FAQ'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-line">
            <div>
              <h2 className="text-[18px] font-medium text-ink">CMS Company FAQs ({faqsList.length})</h2>
              <p className="text-[12px] text-muted mt-0.5">
                Displayed at the top of the FAQs section on About Company.
              </p>
            </div>
            <Link href="/about-company#faqs" className="text-[12px] text-[#0B6FB5] hover:underline">
              Open FAQs →
            </Link>
          </div>

          {loading ? (
            <p className="text-[14px] text-muted py-8 text-center">Loading FAQs...</p>
          ) : faqsList.length === 0 ? (
            <p className="text-[14px] text-muted py-8 text-center">
              No CMS FAQs added yet. All 12 built-in FAQs remain active on About Company.
            </p>
          ) : (
            <div className="space-y-3">
              {faqsList.map((faq) => (
                <div key={faq.id} className="rounded-xl border border-line bg-[#F8FAFC] p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[14px] font-semibold text-ink leading-snug">{faq.q}</h3>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFaq(faq);
                          setFaqForm({ q: faq.q, a: faq.a, sortOrder: faq.sortOrder ?? 0 });
                        }}
                        className="text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[#0B6FB5] cursor-pointer"
                      >
                        Edit
                      </button>
                      <InlineDeleteButton
                        busy={busyKey === faq.id}
                        onConfirm={() => handleDeleteFaq(faq)}
                      />
                    </div>
                  </div>
                  <p className="text-[13px] text-ink/80 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BuiltInCmsSection
        module="faqs"
        onStatusChange={onStatusChange}
        title="Built-in Company FAQs"
        subtitle="Default questions on About Company → FAQs. Delete outdated questions from the website; restore anytime."
        items={builtInFaqs.map((faq) => ({
          itemKey: String(faq.id),
          title: faq.q,
          badge: 'FAQ',
          meta: faq.a,
        }))}
      />
    </div>
  );
}
