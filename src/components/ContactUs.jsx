'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { submitApiForm } from '../config/galleryApi';
import { submitZohoLead } from '../config/zohoLead';
import {
  focusFirstInvalidField,
  validateEmailAddress,
  validateMobileNumber,
  validatePersonName,
  validateRequiredText,
} from '../utils/formValidation';

const CONTACT_FIELD_VALIDATORS = {
  enquiryType: (val) =>
    String(val ?? '').trim() ? '' : 'Please select Material (Purchase) or Contractor.',
  name: (val) => validatePersonName(val, 'Name'),
  mobile: (val) => validateMobileNumber(val),
  email: (val) => validateEmailAddress(val, { required: true }),
  rera: (val) => validateRequiredText(val, 'RERA Reg No.', 3),
  location: (val) => validateRequiredText(val, 'Location', 2),
  remarks: (val, field) => validateRequiredText(val, field?.label || 'Remarks', 3),
};

function validateContactField(field, value) {
  const validator = CONTACT_FIELD_VALIDATORS[field.id];
  if (validator) return validator(value, field);
  if (field.required) return validateRequiredText(value, field.label, 2);
  return '';
}

// 4 distinct contact configurations strictly verbatim from client
const contactConfigs = {
  general: {
    id: 'general',
    hash: '#contact',
    label: 'General Enquiry',
    headline: 'General Enquiry',
    description:
      'Looking for more information about Northstar, our projects, availability, pricing, or site visits? Share your details with us, and our team will guide you with the right information and help you take the next step with confidence.',
    fields: [
      { id: 'name', label: 'Name', type: 'text', placeholder: 'Enter your name', required: true },
      { id: 'mobile', label: 'Mobile', type: 'tel', placeholder: 'Enter mobile number', required: true },
      { id: 'email', label: 'Email', type: 'email', placeholder: 'Enter email address', required: true },
      { id: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Enter your remarks...', required: true }
    ]
  },
  'channel-partner': {
    id: 'channel-partner',
    hash: '#contact/channel-partner',
    label: 'Channel Partner',
    headline: 'Channel Partner Registration',
    description:
      'Partner with Northstar and bring premium real estate opportunities to your clients. Whether you are an independent broker, property consultant, or channel network agent, connect with us to explore project updates, inventory details, and collaboration opportunities.',
    fields: [
      { id: 'name', label: 'Name', type: 'text', placeholder: 'Enter your name', required: true },
      { id: 'mobile', label: 'Mobile', type: 'tel', placeholder: 'Enter mobile number', required: true },
      { id: 'email', label: 'Email', type: 'email', placeholder: 'Enter email address', required: true },
      { id: 'rera', label: 'RERA Reg No.', type: 'text', placeholder: 'Enter RERA registration number', required: true },
      { id: 'remarks', label: 'Remark', type: 'textarea', placeholder: 'Enter your remark...', required: true }
    ]
  },
  'land-owner': {
    id: 'land-owner',
    hash: '#contact/land-owner',
    label: 'Land Owner/Joint Development',
    headline: 'Land Owner / Joint Development',
    description:
      'Northstar welcomes landowners and joint development partners who wish to transform valuable land into well-planned, high-quality real estate projects. With a strong focus on trust, transparency, design, execution, and long-term value creation, we work towards building developments that benefit both landowners and future communities. Submit your details, and our Business Development team will contact you to review the opportunity and take the discussion forward.',
    fields: [
      { id: 'name', label: 'Name', type: 'text', placeholder: 'Enter your name', required: true },
      { id: 'mobile', label: 'Mobile', type: 'tel', placeholder: 'Enter mobile number', required: true },
      { id: 'email', label: 'Email', type: 'email', placeholder: 'Enter email address', required: true },
      { id: 'location', label: 'Location', type: 'text', placeholder: 'Enter location of land / property', required: true },
      { id: 'remarks', label: 'Remark', type: 'textarea', placeholder: 'Enter your remark...', required: true }
    ]
  },
  vendor: {
    id: 'vendor',
    hash: '#contact/vendor',
    label: 'Vendor / Contractor Enquiry',
    headline: 'Vendor / Contractor Enquiry',
    description:
      'Northstar welcomes trusted vendors, contractors, consultants, and service partners who share our commitment to quality, timely execution, safety, and professional standards. If your services align with our project requirements, submit your details and our concerned team will review your profile and connect with you for suitable opportunities.',
    fields: [
      {
        id: 'enquiryType',
        label: 'Vendor / Contractor',
        type: 'select',
        placeholder: 'Select Material (Purchase) or Contractor',
        options: [
          { label: 'Material (Purchase)', value: 'Vendor' },
          { label: 'Contractor', value: 'Contractor' }
        ],
        required: true
      },
      { id: 'name', label: 'Name', type: 'text', placeholder: 'Enter your name', required: true },
      { id: 'mobile', label: 'Mobile', type: 'tel', placeholder: 'Enter mobile number', required: true },
      { id: 'email', label: 'Email', type: 'email', placeholder: 'Enter email address', required: true },
      { id: 'remarks', label: 'Remark', type: 'textarea', placeholder: 'Enter your remark...', required: true }
    ]
  }
};

export default function ContactUs({ type = 'general' }) {
  const config = contactConfigs[type] || contactConfigs.general;
  const [formData, setFormData] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    setIsSubmitted(false);
    setSubmitError('');
    setFieldErrors({});
    setFormData({});
  }, [type]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field.id]: value }));
    if (fieldErrors[field.id]) {
      const nextErr = validateContactField(field, value);
      setFieldErrors((prev) => ({ ...prev, [field.id]: nextErr }));
    }
    if (submitError) setSubmitError('');
  };

  const handleFieldBlur = (field) => {
    const nextErr = validateContactField(field, formData[field.id] || '');
    setFieldErrors((prev) => ({ ...prev, [field.id]: nextErr }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const nextErrors = {};
    const cleanedData = {};
    for (const field of config.fields) {
      const rawVal = formData[field.id] || '';
      const err = validateContactField(field, rawVal);
      if (err) nextErrors[field.id] = err;
      cleanedData[field.id] = String(rawVal).trim();
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError('Please fix the highlighted fields below before submitting.');
      focusFirstInvalidField(
        config.fields.map((f) => f.id),
        nextErrors,
        (id) => `contact-${config.id}-${id}`,
      );
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    const sendContactEmail = () =>
      submitApiForm(
        '/contact-submit',
        {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: config.id,
            ...cleanedData,
          }),
        },
        'Unable to submit your enquiry right now. Please try again.'
      );

    try {
      if (config.id === 'general') {
        const [zohoResult, emailResult] = await Promise.allSettled([
          submitZohoLead({
            lastName: cleanedData.name,
            mobile: cleanedData.mobile,
            email: cleanedData.email,
            message: cleanedData.remarks,
            projectName: 'Contact Us - General Enquiry',
          }),
          sendContactEmail(),
        ]);

        if (emailResult.status === 'rejected') {
          throw emailResult.reason;
        }
        if (zohoResult.status === 'rejected') {
          throw zohoResult.reason;
        }
      } else {
        await sendContactEmail();
      }

      setIsSubmitted(true);
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit your enquiry right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({});
    setFieldErrors({});
    setSubmitError('');
    setIsSubmitted(false);
  };

  return (
    <main className="min-h-screen bg-[#F9FBFC] text-ink">

      {/* ─────────────────────────────────────────────────────────────
          COMPACT CLEAN HEADER (Option 1: Crisp Clean Luxury)
      ───────────────────────────────────────────────────────────── */}
      <section className="bg-bg text-ink pt-28 pb-6 sm:pt-32 sm:pb-8 border-b border-line relative overflow-hidden">
        <div className="max-w-[1120px] mx-auto px-6 sm:px-8 relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] sm:text-[12px] tracking-[0.2em] uppercase font-body font-semibold text-muted mb-2">
              <Link href="/" className="hover:text-ink transition-colors">Home</Link>
              <span>/</span>
              <Link href="/contact" className="hover:text-ink transition-colors">Contact</Link>
              <span>/</span>
              <span className="text-accent font-medium">{config.label}</span>
            </div>
            <h1 className="text-[28px] sm:text-[36px] lg:text-[42px] font-body font-normal text-ink leading-tight">
              {config.headline}
            </h1>
          </div>

          <div className="text-[13px] font-body text-muted flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Direct: <a href="tel:+918657553355" className="text-ink font-medium hover:text-accent transition-colors">+91 86575 53355</a></span>
            <span className="hidden sm:inline text-line">·</span>
            <span>Email: <a href="mailto:support@northstarhomes.in" className="text-ink font-medium hover:text-accent transition-colors">support@northstarhomes.in</a></span>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          FORM SECTION (Immediately visible right on load without scrolling)
      ───────────────────────────────────────────────────────────── */}
      <section className="py-7 sm:py-10">
        <div className="max-w-[840px] mx-auto px-6 sm:px-8">

          {/* Form Card */}
          <div className="bg-white border border-line shadow-sm rounded-2xl overflow-hidden p-6 sm:p-10">
            
            {/* Description strip */}
            <div className="border-l-3 border-[#0B6FB5] pl-4 sm:pl-5 mb-8">
              <p className="text-[14px] sm:text-[15px] font-body text-muted leading-relaxed">
                {config.description}
              </p>
            </div>

            <AnimatePresence mode="wait">
              {isSubmitted ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="text-center py-10"
                >
                  <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-5 border border-emerald-200">
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-[26px] font-heading font-normal text-ink mb-2">
                    Thank You
                  </h3>
                  <p className="text-[15px] font-body font-light text-muted max-w-[480px] mx-auto mb-6 leading-relaxed">
                    Your details for <strong>{config.label}</strong> have been submitted. Our team will review and get in touch with you.
                  </p>
                  <button
                    onClick={handleReset}
                    className="px-7 py-3 bg-deep text-white text-[12px] tracking-[0.16em] uppercase font-semibold font-body hover:bg-accent transition-colors cursor-pointer"
                  >
                    Submit Another Enquiry
                  </button>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                    {config.fields.filter(f => f.type !== 'textarea').map(field => {
                      const errMsg = fieldErrors[field.id];
                      const fieldInputId = `contact-${config.id}-${field.id}`;
                      return (
                        <div
                          key={field.id}
                          className={config.fields.filter(f => f.type !== 'textarea').length % 2 !== 0 && (field.id === 'location' || field.id === 'rera') ? 'md:col-span-2' : ''}
                        >
                          <label htmlFor={fieldInputId} className="block text-[12px] tracking-[0.16em] uppercase font-body font-semibold text-ink mb-2">
                            {field.label} <span className="text-red-500">*</span>
                          </label>
                          {field.type === 'select' ? (
                            <select
                              id={fieldInputId}
                              required={field.required}
                              aria-invalid={Boolean(errMsg)}
                              value={formData[field.id] || ''}
                              onChange={(e) => handleInputChange(field, e.target.value)}
                              onBlur={() => handleFieldBlur(field)}
                              className={`w-full px-4 py-3 bg-[#EEF5FB]/40 border rounded-lg text-ink font-body text-[15px] focus:outline-none focus:bg-white transition-all cursor-pointer ${
                                errMsg ? 'border-red-500 focus:border-red-500' : 'border-line focus:border-accent'
                              }`}
                            >
                              <option value="" disabled>{field.placeholder}</option>
                              {field.options?.map(opt => {
                                const option = typeof opt === 'string' ? { label: opt, value: opt } : opt;
                                return (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                );
                              })}
                            </select>
                          ) : (
                            <input
                              id={fieldInputId}
                              type={field.type}
                              required={field.required}
                              aria-invalid={Boolean(errMsg)}
                              placeholder={field.placeholder}
                              value={formData[field.id] || ''}
                              onChange={(e) => handleInputChange(field, e.target.value)}
                              onBlur={() => handleFieldBlur(field)}
                              className={`w-full px-4 py-3 bg-[#EEF5FB]/40 border rounded-lg text-ink font-body text-[15px] placeholder:text-muted/60 focus:outline-none focus:bg-white transition-all ${
                                errMsg ? 'border-red-500 focus:border-red-500' : 'border-line focus:border-accent'
                              }`}
                            />
                          )}
                          {errMsg && (
                            <p className="mt-1.5 text-[12px] text-red-600 font-medium" role="alert">
                              {errMsg}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Textarea fields (Remarks / Remark) */}
                  {config.fields.filter(f => f.type === 'textarea').map(field => {
                    const errMsg = fieldErrors[field.id];
                    const textareaId = `contact-${config.id}-${field.id}`;
                    return (
                      <div key={field.id}>
                        <label htmlFor={textareaId} className="block text-[12px] tracking-[0.16em] uppercase font-body font-semibold text-ink mb-2">
                          {field.label} <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          id={textareaId}
                          rows={4}
                          required={field.required}
                          aria-invalid={Boolean(errMsg)}
                          placeholder={field.placeholder}
                          value={formData[field.id] || ''}
                          onChange={(e) => handleInputChange(field, e.target.value)}
                          onBlur={() => handleFieldBlur(field)}
                          className={`w-full px-4 py-3 bg-[#EEF5FB]/40 border rounded-lg text-ink font-body text-[15px] placeholder:text-muted/60 focus:outline-none focus:bg-white transition-all resize-y ${
                            errMsg ? 'border-red-500 focus:border-red-500' : 'border-line focus:border-accent'
                          }`}
                        />
                        {errMsg && (
                          <p className="mt-1.5 text-[12px] text-red-600 font-medium" role="alert">
                            {errMsg}
                          </p>
                        )}
                      </div>
                    );
                  })}

                  {submitError && (
                    <div
                      role="alert"
                      className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[13.5px] font-body"
                    >
                      {submitError}
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="pt-2 flex items-center justify-between flex-wrap gap-4">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto min-w-[200px] px-8 py-3.5 bg-btn-bg text-btn-ink hover:bg-ink text-[13px] tracking-[0.16em] uppercase font-semibold font-body transition-all duration-300 shadow cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit Details'}
                    </button>
                    <span className="text-[12px] text-muted font-body">
                      We respect your privacy. Details are kept strictly confidential.
                    </span>
                  </div>

                </form>
              )}
            </AnimatePresence>

          </div>

          {/* Quick Concierge Info Strip */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-white border border-line text-center flex flex-col justify-center">
              <span className="text-[10px] tracking-[0.2em] uppercase font-semibold text-muted block mb-1.5">Direct Line</span>
              <a href="tel:+918657553355" className="text-[14px] font-medium text-accent hover:underline">+91 86575 53355</a>
            </div>
            <div className="p-5 rounded-xl bg-white border border-line text-center flex flex-col justify-center">
              <span className="text-[10px] tracking-[0.2em] uppercase font-semibold text-muted block mb-1.5">Email Concierge</span>
              <a href="mailto:support@northstarhomes.in" className="text-[14px] font-medium text-accent hover:underline">support@northstarhomes.in</a>
            </div>
            <div className="sm:col-span-2 p-6 rounded-xl bg-white border border-line text-center">
              <span className="text-[10px] tracking-[0.2em] uppercase font-semibold text-muted block mb-2">Corporate Office</span>
              <p className="text-[14px] font-semibold text-ink mb-1">
                NORTHSTAR Homes and Spaces Pvt Ltd.
              </p>
              <p className="text-[13px] font-normal text-ink/85 leading-[1.65]">
                2-105/88&amp;86/RNV/6F-UN-6A/1, 6th Floor AVK SRI Harsha Icon,
                <br className="hidden sm:inline" />{' '}
                Nanakramguda, Serilingampally, Rangareddy, Hyderabad-500032
              </p>
            </div>
          </div>

        </div>
      </section>

    </main>
  );
}
