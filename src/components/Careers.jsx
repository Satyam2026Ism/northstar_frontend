'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { fetchCareerOpenings, fetchHiddenKeySet, submitApiForm } from '../config/galleryApi';
import { scrollToSectionById } from '../utils/hashNavigation';
import {
  builtInOpenings,
  CAREER_DEPARTMENT_OPTIONS,
  CAREER_EXPERIENCE_OPTIONS,
} from '../data/careersData';
import {
  focusFirstInvalidField,
  validateEmailAddress,
  validateMobileNumber,
  validatePersonName,
  validateRequiredText,
} from '../utils/formValidation';

// Built-in openings imported from ../data/careersData

const departmentOptions = CAREER_DEPARTMENT_OPTIONS;

const experienceOptions = CAREER_EXPERIENCE_OPTIONS;

const MAX_RESUME_BYTES = 4 * 1024 * 1024;
const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'];

const FORM_LABEL_CLASS = 'block text-[11.5px] tracking-[0.16em] uppercase font-body font-semibold text-ink mb-2';
const FORM_FIELD_CLASS =
  'w-full px-4 py-3 rounded-lg bg-[#EEF5FB]/65 border border-[#C2D8EB] text-ink placeholder:text-[#5B728A] text-[15px] font-normal focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 focus:bg-white transition-all';
const FORM_FIELD_ERROR_CLASS =
  'w-full px-4 py-3 rounded-lg bg-red-50/40 border border-red-500 text-ink placeholder:text-[#5B728A] text-[15px] font-normal focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 focus:bg-white transition-all';

const CAREER_VALIDATORS = {
  fullName: (val) => validatePersonName(val, 'Full name'),
  mobileNumber: (val) => validateMobileNumber(val),
  emailAddress: (val) => validateEmailAddress(val, { required: true }),
  currentLocation: (val) => validateRequiredText(val, 'Current location', 2),
  positionAppliedFor: (val) => validateRequiredText(val, 'Position applied for', 2),
  department: (val) => (String(val ?? '').trim() ? '' : 'Department is required.'),
  totalExperience: (val) => (String(val ?? '').trim() ? '' : 'Total experience is required.'),
};

const CAREER_VALIDATE_ORDER = [
  'fullName',
  'mobileNumber',
  'emailAddress',
  'currentLocation',
  'positionAppliedFor',
  'department',
  'totalExperience',
  'resume',
  'consent',
];

function FormSectionHeader({ number, title }) {
  return (
    <div className="flex items-center gap-3 mb-6 px-4 py-3 rounded-xl bg-[#EEF5FB] border-l-4 border-accent border-y border-r border-y-line border-r-line">
      <span className="w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center text-[12px] font-bold shadow-xs shrink-0">
        {number}
      </span>
      <h3 className="text-[19px] sm:text-[20px] font-heading text-ink font-semibold tracking-tight">
        {title}
      </h3>
    </div>
  );
}

export default function Careers() {
  const [activeDeptFilter, setActiveDeptFilter] = useState('All');
  const [cmsOpenings, setCmsOpenings] = useState([]);
  const [hiddenCareerKeys, setHiddenCareerKeys] = useState(() => new Set());
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    Promise.allSettled([fetchCareerOpenings(true), fetchHiddenKeySet('careers')])
      .then(([openingsRes, hiddenRes]) => {
        if (!active) return;
        setCmsOpenings(openingsRes.status === 'fulfilled' ? openingsRes.value || [] : []);
        setHiddenCareerKeys(hiddenRes.status === 'fulfilled' ? hiddenRes.value : new Set());
      });
    return () => {
      active = false;
    };
  }, []);

  // Application Form State
  const [formData, setFormData] = useState({
    fullName: '',
    mobileNumber: '',
    emailAddress: '',
    currentLocation: '',
    positionAppliedFor: '',
    department: 'Engineering',
    totalExperience: '3–5 Years',
    currentCompany: '',
    currentCtc: '',
    expectedCtc: '',
    noticePeriod: '30 Days',
    message: '',
    consent: false
  });

  const mergedOpenings = useMemo(
    () => [
      ...cmsOpenings,
      ...builtInOpenings.filter((item) => !hiddenCareerKeys.has(String(item.id))),
    ],
    [cmsOpenings, hiddenCareerKeys]
  );

  const visibleDepartments = useMemo(
    () => Array.from(new Set([...departmentOptions, ...mergedOpenings.map((item) => item.dept)])),
    [mergedOpenings]
  );

  // Filter openings
  const filteredOpenings = activeDeptFilter === 'All'
    ? mergedOpenings
    : mergedOpenings.filter(item => item.dept === activeDeptFilter);

  const handleApplyClick = (position, dept) => {
    setIsSubmitted(false);
    setSubmitError('');
    setFieldErrors((prev) => ({ ...prev, positionAppliedFor: '', department: '' }));
    setFormData(prev => ({
      ...prev,
      positionAppliedFor: position,
      department: dept || prev.department
    }));
    scrollToSectionById('apply-form');
  };

  const handleFieldChange = (fieldKey, value) => {
    setFormData((prev) => ({ ...prev, [fieldKey]: value }));
    if (fieldErrors[fieldKey] && CAREER_VALIDATORS[fieldKey]) {
      setFieldErrors((prev) => ({
        ...prev,
        [fieldKey]: CAREER_VALIDATORS[fieldKey](value),
      }));
    }
    if (submitError) setSubmitError('');
  };

  const handleFieldBlur = (fieldKey) => {
    const validator = CAREER_VALIDATORS[fieldKey];
    if (!validator) return;
    setFieldErrors((prev) => ({
      ...prev,
      [fieldKey]: validator(formData[fieldKey]),
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const ext = file.name.includes('.')
      ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
      : '';
    if (!ALLOWED_RESUME_EXTENSIONS.includes(ext)) {
      const msg = 'Please upload a PDF, DOC, or DOCX resume file.';
      setSubmitError(msg);
      setFieldErrors((prev) => ({ ...prev, resume: msg }));
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      const msg = 'Resume file size must be 4 MB or less.';
      setSubmitError(msg);
      setFieldErrors((prev) => ({ ...prev, resume: msg }));
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    setSubmitError('');
    setFieldErrors((prev) => ({ ...prev, resume: '' }));
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const nextErrors = {};
    for (const [key, validator] of Object.entries(CAREER_VALIDATORS)) {
      const err = validator(formData[key]);
      if (err) nextErrors[key] = err;
    }
    if (!selectedFile) {
      nextErrors.resume = 'Please upload your Resume / CV (PDF, DOC, or DOCX).';
    }
    if (!formData.consent) {
      nextErrors.consent = 'Please check the consent box to proceed with your application.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError('Please fix the highlighted fields before submitting your application.');
      focusFirstInvalidField(
        CAREER_VALIDATE_ORDER,
        nextErrors,
        (key) => (key === 'resume' ? 'resume-dropzone' : `career-${key}`),
      );
      return;
    }

    setFieldErrors({});
    const payload = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      payload.append(key, typeof value === 'string' ? value.trim() : String(value));
    });
    payload.append('resume', selectedFile);

    setIsSubmitting(true);
    try {
      await submitApiForm(
        '/career-apply',
        { body: payload },
        'Unable to submit your application right now. Please try again.'
      );

      setFieldErrors({});
      setIsSubmitted(true);
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit your application right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-bg text-ink pt-28 lg:pt-36">

      {/* ─────────────────────────────────────────────────────────────
          SECTION 1: HERO & CULTURE NARRATIVE (Option 1: Crisp Clean Luxury)
      ───────────────────────────────────────────────────────────── */}
      <section className="relative py-16 lg:py-24 bg-bg text-ink border-b border-line overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 relative z-10">
          
          {/* Eyebrow, Title & Core Message */}
          <div className="max-w-[800px] mb-10 lg:mb-12">
            <span className="text-[12px] sm:text-[13px] tracking-[0.24em] uppercase text-accent font-body font-semibold mb-3 block">
              People & Culture · Northstar Homes
            </span>
            <h1 className="text-[40px] sm:text-[52px] lg:text-[60px] font-body font-semibold leading-[1.08] text-ink tracking-tight mb-5">
              Careers
            </h1>
            <p className="text-[19px] sm:text-[22px] font-body font-medium text-accent leading-snug max-w-2xl">
              At Northstar, we believe great spaces are built by exceptional people.
            </p>
          </div>

          {/* Concise Editorial Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 pt-8 border-t border-line">
            <div className="text-[15px] sm:text-[16px] font-body font-normal text-[#334A61] leading-[1.8] space-y-4">
              <p>
                Our teams bring together planning, architecture, engineering, construction, and customer experience with one shared commitment — creating homes and communities of enduring quality.
              </p>
            </div>

            <div className="space-y-6 text-[15px] sm:text-[16px] font-body font-normal text-[#334A61] leading-[1.8]">
              <p>
                Whether you are an established professional or starting your career, Northstar offers an environment where craftsmanship, integrity, and purposeful work make a real difference.
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollToSectionById('apply-form')}
                  className="inline-flex items-center justify-center min-h-12 px-7 py-3 text-[12px] tracking-[0.16em] uppercase font-semibold bg-accent hover:bg-[#084E82] text-white rounded-lg shadow-sm transition-all duration-300 cursor-pointer"
                >
                  Direct Application
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSectionById('openings')}
                  className="inline-flex items-center justify-center min-h-12 px-7 py-3 text-[12px] tracking-[0.16em] uppercase font-semibold border border-[#B8D2E8] text-ink rounded-lg hover:border-accent hover:text-accent bg-[#EEF5FB]/80 transition-all duration-300 cursor-pointer"
                >
                  Current Openings
                </button>
              </div>
            </div>
          </div>

        </div>
      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION 2: APPLICATION FORM (Direct Application / Career Form) (Career Form for Interested Candidate)
      ───────────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-28 bg-bg border-b border-line" id="apply-form" ref={formRef}>
        <div className="max-w-[1000px] mx-auto px-6 lg:px-10">

          {/* Form Header */}
          <div className="text-center max-w-[700px] mx-auto mb-14 lg:mb-18">
            <span className="text-[13px] sm:text-[14px] tracking-[0.24em] uppercase text-accent font-body font-semibold mb-2 block">
              Career Form for Interested Candidate
            </span>
            <h2 className="text-[34px] sm:text-[44px] lg:text-[48px] font-heading font-semibold text-ink leading-tight mb-4">
              Career Application Form
            </h2>
            <p className="text-[#334A61] font-normal text-[15px] sm:text-[16px] leading-relaxed">
              Please fill in your details below. Our Talent Acquisition team will carefully review your profile and connect with you.
            </p>
          </div>

          {/* Success Banner */}
          {isSubmitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-10 lg:p-14 bg-[#E8F5E9] rounded-2xl border border-[#A5D6A7] text-center"
            >
              <div className="w-16 h-16 rounded-full bg-[#2E7D32] text-white flex items-center justify-center mx-auto mb-5 shadow-md">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-[28px] font-heading text-ink mb-3 font-normal">
                Application Received!
              </h3>
              <p className="text-muted max-w-[500px] mx-auto mb-8 font-light text-[15px] leading-relaxed">
                Thank you for applying to Northstar Homes. Your resume and application have been submitted to our recruitment team. If your profile aligns with our requirements, our HR team will reach out to you shortly.
              </p>
              <button
                onClick={() => {
                  setIsSubmitted(false);
                  setSubmitError('');
                  setFormData({
                    fullName: '',
                    mobileNumber: '',
                    emailAddress: '',
                    currentLocation: '',
                    positionAppliedFor: '',
                    department: 'Engineering',
                    totalExperience: '3–5 Years',
                    currentCompany: '',
                    currentCtc: '',
                    expectedCtc: '',
                    noticePeriod: '30 Days',
                    message: '',
                    consent: false
                  });
                  setSelectedFile(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                className="px-8 py-3 rounded-lg bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-semibold hover:bg-accent transition-colors"
              >
                Submit Another Application
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="bg-white rounded-2xl border border-[#C2D8EB] p-8 sm:p-12 shadow-[0_12px_36px_rgba(7,41,74,0.06)] space-y-12">

              {/* ── Sub-group 1: Personal Details ── */}
              <div>
                <FormSectionHeader number="01" title="Personal Details" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="career-fullName" className={FORM_LABEL_CLASS}>
                      Full Name *
                    </label>
                    <input
                      id="career-fullName"
                      type="text"
                      required
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      placeholder="e.g. Rahul Sharma"
                      value={formData.fullName}
                      onChange={(e) => handleFieldChange('fullName', e.target.value)}
                      onBlur={() => handleFieldBlur('fullName')}
                      className={fieldErrors.fullName ? FORM_FIELD_ERROR_CLASS : FORM_FIELD_CLASS}
                    />
                    {fieldErrors.fullName && (
                      <p className="mt-1.5 text-[12px] text-red-600 font-medium" role="alert">
                        {fieldErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="career-mobileNumber" className={FORM_LABEL_CLASS}>
                      Mobile Number *
                    </label>
                    <input
                      id="career-mobileNumber"
                      type="tel"
                      required
                      aria-invalid={Boolean(fieldErrors.mobileNumber)}
                      placeholder="+91 98765 43210"
                      value={formData.mobileNumber}
                      onChange={(e) => handleFieldChange('mobileNumber', e.target.value)}
                      onBlur={() => handleFieldBlur('mobileNumber')}
                      className={fieldErrors.mobileNumber ? FORM_FIELD_ERROR_CLASS : FORM_FIELD_CLASS}
                    />
                    {fieldErrors.mobileNumber && (
                      <p className="mt-1.5 text-[12px] text-red-600 font-medium" role="alert">
                        {fieldErrors.mobileNumber}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="career-emailAddress" className={FORM_LABEL_CLASS}>
                      Email Address *
                    </label>
                    <input
                      id="career-emailAddress"
                      type="email"
                      required
                      aria-invalid={Boolean(fieldErrors.emailAddress)}
                      placeholder="rahul.sharma@example.com"
                      value={formData.emailAddress}
                      onChange={(e) => handleFieldChange('emailAddress', e.target.value)}
                      onBlur={() => handleFieldBlur('emailAddress')}
                      className={fieldErrors.emailAddress ? FORM_FIELD_ERROR_CLASS : FORM_FIELD_CLASS}
                    />
                    {fieldErrors.emailAddress && (
                      <p className="mt-1.5 text-[12px] text-red-600 font-medium" role="alert">
                        {fieldErrors.emailAddress}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="career-currentLocation" className={FORM_LABEL_CLASS}>
                      Current Location *
                    </label>
                    <input
                      id="career-currentLocation"
                      type="text"
                      required
                      aria-invalid={Boolean(fieldErrors.currentLocation)}
                      placeholder="e.g. Hyderabad / Visakhapatnam / Bangalore"
                      value={formData.currentLocation}
                      onChange={(e) => handleFieldChange('currentLocation', e.target.value)}
                      onBlur={() => handleFieldBlur('currentLocation')}
                      className={fieldErrors.currentLocation ? FORM_FIELD_ERROR_CLASS : FORM_FIELD_CLASS}
                    />
                    {fieldErrors.currentLocation && (
                      <p className="mt-1.5 text-[12px] text-red-600 font-medium" role="alert">
                        {fieldErrors.currentLocation}
                      </p>
                    )}
                  </div>
                </div>
              </div>


              {/* ── Sub-group 2: Job Details ── */}
              <div>
                <FormSectionHeader number="02" title="Job Details" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="career-positionAppliedFor" className={FORM_LABEL_CLASS}>
                      Position Applied For *
                    </label>
                    <input
                      id="career-positionAppliedFor"
                      type="text"
                      required
                      aria-invalid={Boolean(fieldErrors.positionAppliedFor)}
                      placeholder="e.g. Senior Project Engineer"
                      value={formData.positionAppliedFor}
                      onChange={(e) => handleFieldChange('positionAppliedFor', e.target.value)}
                      onBlur={() => handleFieldBlur('positionAppliedFor')}
                      className={fieldErrors.positionAppliedFor ? FORM_FIELD_ERROR_CLASS : FORM_FIELD_CLASS}
                    />
                    {fieldErrors.positionAppliedFor && (
                      <p className="mt-1.5 text-[12px] text-red-600 font-medium" role="alert">
                        {fieldErrors.positionAppliedFor}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="career-department" className={FORM_LABEL_CLASS}>
                      Department *
                    </label>
                    <select
                      id="career-department"
                      value={formData.department}
                      onChange={(e) => handleFieldChange('department', e.target.value)}
                      className={`${FORM_FIELD_CLASS} cursor-pointer`}
                    >
                      {visibleDepartments.map((opt, i) => (
                        <option key={i} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="career-totalExperience" className={FORM_LABEL_CLASS}>
                      Total Experience *
                    </label>
                    <select
                      id="career-totalExperience"
                      value={formData.totalExperience}
                      onChange={(e) => handleFieldChange('totalExperience', e.target.value)}
                      className={`${FORM_FIELD_CLASS} cursor-pointer`}
                    >
                      {experienceOptions.map((exp, i) => (
                        <option key={i} value={exp}>{exp}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={FORM_LABEL_CLASS}>
                      Current / Previous Company
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ABC Real Estate / XYZ Infra"
                      value={formData.currentCompany}
                      onChange={(e) => setFormData({ ...formData, currentCompany: e.target.value })}
                      className={FORM_FIELD_CLASS}
                    />
                  </div>

                  <div>
                    <label className={FORM_LABEL_CLASS}>
                      Current CTC (LPA)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ₹ 8.5 LPA"
                      value={formData.currentCtc}
                      onChange={(e) => setFormData({ ...formData, currentCtc: e.target.value })}
                      className={FORM_FIELD_CLASS}
                    />
                  </div>

                  <div>
                    <label className={FORM_LABEL_CLASS}>
                      Expected CTC (LPA)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ₹ 11.0 LPA"
                      value={formData.expectedCtc}
                      onChange={(e) => setFormData({ ...formData, expectedCtc: e.target.value })}
                      className={FORM_FIELD_CLASS}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={FORM_LABEL_CLASS}>
                      Notice Period
                    </label>
                    <select
                      value={formData.noticePeriod}
                      onChange={(e) => setFormData({ ...formData, noticePeriod: e.target.value })}
                      className={`${FORM_FIELD_CLASS} cursor-pointer`}
                    >
                      <option value="Immediate">Immediate Joiner</option>
                      <option value="15 Days">15 Days</option>
                      <option value="30 Days">30 Days</option>
                      <option value="60 Days">60 Days</option>
                      <option value="90 Days">90 Days</option>
                    </select>
                  </div>
                </div>
              </div>


              {/* ── Sub-group 3: Resume Upload ── */}
              <div>
                <FormSectionHeader number="03" title="Resume Upload" />

                <div
                  id="resume-dropzone"
                  tabIndex={-1}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                    fieldErrors.resume
                      ? 'border-red-500 bg-red-50/40'
                      : 'border-[#B2CEE7] hover:border-accent bg-[#EEF5FB]/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="resume-file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label htmlFor="resume-file" className="cursor-pointer flex flex-col items-center">
                    <div className="w-14 h-14 rounded-full bg-accent/15 text-accent flex items-center justify-center mb-4">
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>

                    {selectedFile ? (
                      <div>
                        <span className="text-[15px] font-semibold text-ink block mb-1">
                          {selectedFile.name}
                        </span>
                        <span className="text-[12px] text-accent font-semibold">
                          Click to choose a different file
                        </span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-[15px] font-semibold text-ink block mb-1">
                          Upload Resume / CV *
                        </span>
                        <span className="text-[13px] text-[#334A61] block mb-2 font-normal">
                          Drag and drop here, or browse files
                        </span>
                        <span className="inline-block px-3 py-1 bg-white border border-[#C2D8EB] rounded-md text-[11px] font-medium tracking-wider uppercase text-ink/80">
                          Accepted formats: PDF, DOC, DOCX · Max 4 MB
                        </span>
                      </div>
                    )}
                  </label>
                </div>
                {fieldErrors.resume && (
                  <p className="mt-2 text-[12.5px] text-red-600 font-medium" role="alert">
                    {fieldErrors.resume}
                  </p>
                )}
              </div>


              {/* ── Sub-group 4: Message ── */}
              <div>
                <FormSectionHeader number="04" title="Why Northstar?" />

                <div>
                  <label className={FORM_LABEL_CLASS}>
                    Tell us briefly why you would like to join Northstar
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Share a brief note on what inspires you about our communities and how your expertise can contribute to our vision..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className={`${FORM_FIELD_CLASS} resize-y`}
                  />
                </div>
              </div>


              {/* ── Sub-group 5: Consent & Submit ── */}
              <div className="pt-4 border-t border-line space-y-6">
                <div>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      id="career-consent"
                      type="checkbox"
                      required
                      checked={formData.consent}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFormData({ ...formData, consent: checked });
                        if (checked && fieldErrors.consent) {
                          setFieldErrors((prev) => ({ ...prev, consent: '' }));
                        }
                      }}
                      className="mt-1 w-4 h-4 rounded text-accent focus:ring-accent border-[#9ABCE0]"
                    />
                    <span className="text-[13px] sm:text-[14px] text-ink font-body font-normal leading-relaxed">
                      I agree to share my details with Northstar Homes for recruitment purposes.
                    </span>
                  </label>
                  {fieldErrors.consent && (
                    <p className="mt-1.5 text-[12px] text-red-600 font-medium" role="alert">
                      {fieldErrors.consent}
                    </p>
                  )}
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[13.5px] font-body"
                  >
                    {submitError}
                  </div>
                )}

                <div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center min-h-13 px-10 py-4 text-[13px] tracking-[0.2em] uppercase font-semibold bg-accent hover:bg-[#084E82] text-white rounded-lg shadow-lg transition-colors duration-300 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Submitting Application...' : 'Submit Application \u2192'}
                  </button>
                </div>
              </div>

            </form>
          )}

        </div>
      </section>


      {/* ─────────────────────────────────────────────────────────────
          SECTION 3: CURRENT OPENINGS (Explore Current Openings)
      ───────────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-28 bg-[#EEF5FB] border-b border-line" id="openings">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10">

          {/* Section Header */}
          <div className="flex flex-wrap justify-between items-end gap-6 mb-12 lg:mb-16">
            <div>
              <span className="text-[13px] sm:text-[14px] tracking-[0.24em] uppercase text-accent font-body font-semibold mb-2 block">
                Opportunities to Grow
              </span>
              <h2 className="text-[34px] sm:text-[44px] lg:text-[48px] font-heading font-semibold text-ink leading-tight">
                Our Openings
              </h2>
            </div>
            <p className="text-ink/80 font-normal text-[15px] sm:text-[16px] max-w-[460px] leading-relaxed">
              Explore current openings and take the next step in your career with Northstar.
            </p>
          </div>

          {/* Department Filter Pills */}
          <div className="flex flex-wrap gap-2 sm:gap-2.5 mb-10 pb-4 border-b border-[#C6DAEC]">
            <button
              onClick={() => setActiveDeptFilter('All')}
              className={`px-4 sm:px-5 py-2.5 sm:py-2 rounded-full text-[11px] sm:text-[12px] tracking-[0.14em] uppercase font-body transition-all duration-300 cursor-pointer ${
                activeDeptFilter === 'All'
                  ? 'bg-ink text-white font-semibold shadow-md'
                  : 'bg-white text-ink/80 hover:text-accent hover:border-accent font-medium border border-[#C6DAEC]'
              }`}
            >
              All Openings ({mergedOpenings.length})
            </button>
            {visibleDepartments.map((dept, idx) => {
              const count = mergedOpenings.filter(item => item.dept === dept).length;
              if (count === 0) return null;
              return (
                <button
                  key={idx}
                  onClick={() => setActiveDeptFilter(dept)}
                  className={`px-4 sm:px-5 py-2.5 sm:py-2 rounded-full text-[11px] sm:text-[12px] tracking-[0.14em] uppercase font-body transition-all duration-300 cursor-pointer ${
                    activeDeptFilter === dept
                      ? 'bg-ink text-white font-semibold shadow-md'
                      : 'bg-white text-ink/80 hover:text-accent hover:border-accent font-medium border border-[#C6DAEC]'
                  }`}
                >
                  {dept} ({count})
                </button>
              );
            })}
          </div>

          {/* Openings List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {filteredOpenings.map((job) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.4 }}
                className="bg-white rounded-2xl border border-[#C2D8EB] border-t-3 border-t-accent p-7 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-xl hover:border-accent/60 transition-all duration-300 group"
              >
                <div>
                  {/* Category & Badge */}
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span className="text-[11px] tracking-[0.18em] uppercase font-semibold text-[#08548C] bg-[#E3F0FB] border border-[#C2DCF2] px-3 py-1 rounded-full">
                      {job.dept}
                    </span>
                    <span className="text-[12px] font-body font-semibold text-ink bg-[#EEF5FB] border border-line px-2.5 py-0.5 rounded-md">
                      {job.type}
                    </span>
                  </div>

                  {/* Job Title */}
                  <h3 className="text-[22px] sm:text-[24px] font-heading font-semibold text-ink group-hover:text-accent transition-colors leading-snug mb-3">
                    {job.title}
                  </h3>

                  {/* Job Meta Badges (Subheading) */}
                  <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-[13px] text-ink/85 font-body font-medium bg-[#EEF5FB]/80 border border-line rounded-lg px-3.5 py-2 mb-5">
                    <span className="flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-accent flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {job.location}
                    </span>
                    <span className="flex items-center gap-1.5 text-accent font-semibold">
                      <svg className="w-4 h-4 text-accent flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {job.experience}
                    </span>
                  </div>

                  {/* Summary */}
                  <p className="text-[14px] sm:text-[15px] font-body text-[#334A61] leading-relaxed mb-6 font-normal">
                    {job.description}
                  </p>
                </div>

                {/* Apply Button */}
                <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
                  <span className="text-[12px] uppercase tracking-wider text-ink/75 font-medium">
                    Role ID: {job.id.toUpperCase()}
                  </span>
                  <button
                    onClick={() => handleApplyClick(job.title, job.dept)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EEF5FB] text-[12px] tracking-[0.14em] uppercase font-semibold text-accent group-hover:bg-accent group-hover:text-white transition-all duration-300 cursor-pointer"
                  >
                    Apply for this Role &rarr;
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Unlisted Position Callout */}
          <div className="mt-12 p-8 rounded-2xl bg-white border border-[#C2D8EB] flex flex-wrap items-center justify-between gap-6 shadow-sm">
            <div>
              <h4 className="text-[20px] font-heading font-semibold text-ink mb-1">
                Don't see an exact match for your profile?
              </h4>
              <p className="text-[#334A61] text-[14px] font-normal">
                We are always excited to connect with exceptional professionals. Send a direct application using our career form above.
              </p>
            </div>
            <button
              onClick={() => handleApplyClick('General Application — Unlisted Role', 'Other')}
              className="px-6 py-3 rounded-lg bg-ink text-white text-[12px] tracking-[0.16em] uppercase font-semibold hover:bg-accent transition-colors cursor-pointer"
            >
              Submit General Application
            </button>
          </div>

        </div>
      </section>

    </main>
  );
}
