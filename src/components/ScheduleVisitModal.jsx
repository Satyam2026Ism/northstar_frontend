'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { siteConfig } from '../siteConfig';
import { submitZohoLead } from '../config/zohoLead';
import {
  validatePersonName,
  validateMobileNumber,
  validateEmailAddress,
} from '../utils/formValidation';
import { useModalLock } from '../utils/useModalLock';

const OPEN_EVENT = 'northstar:open-schedule-visit';

export function openScheduleVisitModal(detail = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail }));
  }
}

export default function ScheduleVisitModal({ activeProject = null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [overrideProject, setOverrideProject] = useState(null);

  const lockedProject = overrideProject || activeProject;
  const isProjectLocked = Boolean(lockedProject?.id);

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    visitDate: '',
    projectId: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setOverrideProject(null);
    setFieldErrors({});
    setSubmitError('');
    setSubmitted(false);
  }, []);

  useModalLock(isOpen, handleClose);

  useEffect(() => {
    const onOpen = (e) => {
      const detail = e?.detail || {};
      if (detail.projectId) {
        setOverrideProject({ id: detail.projectId, name: detail.projectName || '' });
      } else {
        setOverrideProject(null);
      }
      setFieldErrors({});
      setSubmitError('');
      setSubmitted(false);
      setIsOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const todayIso = new Date().toISOString().split('T')[0];

  const validateField = (key, value) => {
    if (key === 'name') return validatePersonName(value, 'Name');
    if (key === 'mobile') return validateMobileNumber(value);
    if (key === 'email') return validateEmailAddress(value, { required: false });
    return '';
  };

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: validateField(key, value) }));
    }
    if (submitError) setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const errors = {
      name: validateField('name', formData.name),
      mobile: validateField('mobile', formData.mobile),
      email: validateField('email', formData.email),
    };
    const filteredErrors = Object.fromEntries(
      Object.entries(errors).filter(([, msg]) => Boolean(msg))
    );

    if (Object.keys(filteredErrors).length > 0) {
      setFieldErrors(filteredErrors);
      setSubmitError('Please fix the highlighted fields before submitting.');
      return;
    }

    const selectedProject = isProjectLocked
      ? lockedProject
      : siteConfig.projects.find((p) => p.id === formData.projectId) || null;

    const visitDetails = [
      '[Site Visit Request]',
      formData.visitDate ? `Preferred Visit Date: ${formData.visitDate}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    setIsSubmitting(true);
    try {
      await submitZohoLead({
        lastName: formData.name.trim(),
        mobile: formData.mobile.trim(),
        email: formData.email.trim(),
        message: visitDetails,
        projectId: selectedProject?.id || '',
        projectName: selectedProject?.name || 'General Site Visit',
        requireEmail: false,
      });

      setSubmitted(true);
      setFormData({
        name: '',
        mobile: '',
        email: '',
        visitDate: '',
        projectId: '',
      });
      setFieldErrors({});
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit your request right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-visit-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] bg-white text-ink rounded-2xl shadow-2xl border border-line overflow-hidden relative"
          >
            {/* Header */}
            <div className="bg-[#07294A] text-white px-6 py-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#7EB8E0] font-semibold mb-1">
                  Private Guided Tour
                </p>
                <h2 id="schedule-visit-title" className="text-[22px] font-heading font-normal text-white leading-snug">
                  Schedule a Site Visit
                </h2>
                {isProjectLocked && lockedProject?.name && (
                  <p className="text-[12.5px] text-white/80 mt-1">
                    Project: <strong className="text-white">{lockedProject.name}</strong>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="p-6">
              {submitted ? (
                <div className="py-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#EEF5FB] text-accent flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-[20px] font-heading font-normal text-ink mb-2">
                    Site Visit Requested
                  </h3>
                  <p className="text-[13.5px] text-muted leading-relaxed mb-6">
                    Thank you! Our property advisor will contact you shortly to confirm your visit
                    {isProjectLocked && lockedProject?.name ? ` for ${lockedProject.name}` : ''}.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-7 py-2.5 rounded-full bg-accent text-white text-[12px] tracking-[0.14em] uppercase font-semibold hover:bg-[#084E82] transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {submitError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[12.5px]">
                      {submitError}
                    </div>
                  )}

                  {/* Name * */}
                  <div>
                    <label htmlFor="sv-name" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1">
                      Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="sv-name"
                      type="text"
                      required
                      placeholder="Your full name"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-lg border bg-soft text-ink text-[14px] focus:outline-none transition-colors ${
                        fieldErrors.name ? 'border-red-400 focus:border-red-500' : 'border-line focus:border-accent'
                      }`}
                    />
                    {fieldErrors.name && (
                      <p className="text-[11.5px] text-red-600 mt-1">{fieldErrors.name}</p>
                    )}
                  </div>

                  {/* Mobile * */}
                  <div>
                    <label htmlFor="sv-mobile" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1">
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="sv-mobile"
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.mobile}
                      onChange={(e) => handleChange('mobile', e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-lg border bg-soft text-ink text-[14px] focus:outline-none transition-colors ${
                        fieldErrors.mobile ? 'border-red-400 focus:border-red-500' : 'border-line focus:border-accent'
                      }`}
                    />
                    {fieldErrors.mobile && (
                      <p className="text-[11.5px] text-red-600 mt-1">{fieldErrors.mobile}</p>
                    )}
                  </div>

                  {/* Email (Optional) */}
                  <div>
                    <label htmlFor="sv-email" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1">
                      Email <span className="text-muted/60 font-normal normal-case">(Optional)</span>
                    </label>
                    <input
                      id="sv-email"
                      type="email"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-lg border bg-soft text-ink text-[14px] focus:outline-none transition-colors ${
                        fieldErrors.email ? 'border-red-400 focus:border-red-500' : 'border-line focus:border-accent'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p className="text-[11.5px] text-red-600 mt-1">{fieldErrors.email}</p>
                    )}
                  </div>

                  {/* Date Picker (Optional) */}
                  <div>
                    <label htmlFor="sv-date" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1">
                      Preferred Visit Date <span className="text-muted/60 font-normal normal-case">(Optional)</span>
                    </label>
                    <input
                      id="sv-date"
                      type="date"
                      min={todayIso}
                      value={formData.visitDate}
                      onChange={(e) => handleChange('visitDate', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-soft text-ink text-[14px] focus:outline-none focus:border-accent transition-colors"
                    />
                  </div>

                  {/* Project Dropdown (Hidden when opened from a project page) */}
                  {!isProjectLocked && (
                    <div>
                      <label htmlFor="sv-project" className="block text-[11px] font-semibold tracking-wider uppercase text-muted mb-1">
                        Select Project <span className="text-muted/60 font-normal normal-case">(Optional)</span>
                      </label>
                      <select
                        id="sv-project"
                        value={formData.projectId}
                        onChange={(e) => handleChange('projectId', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-soft text-ink text-[14px] focus:outline-none focus:border-accent transition-colors"
                      >
                        <option value="">-- Select a Project --</option>
                        {siteConfig.projects.map((proj) => (
                          <option key={proj.id} value={proj.id}>
                            {proj.name} ({proj.city} · {proj.status})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-lg bg-accent text-white font-semibold text-[12.5px] tracking-[0.16em] uppercase hover:bg-[#084E82] transition-all shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? 'Submitting...' : 'Confirm Site Visit'}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
