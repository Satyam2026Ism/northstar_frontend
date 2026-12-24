'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import logoImg from '../assets/Northstar-logo_webp_file-removebg-preview.webp';
import { assetSrc } from '../utils/assetSrc';
import { galleryMedia } from '../data/galleryData';
import BuiltInCmsSection from './BuiltInCmsSection';
import InlineDeleteButton from './InlineDeleteButton';
import TimelineAdminSection from './TimelineAdminSection';
import BlogAdminSection from './BlogAdminSection';
import ProjectProgressAdminSection from './ProjectProgressAdminSection';
import ProjectMediaAdminSection from './ProjectMediaAdminSection';
import ProjectBrochureAdminSection from './ProjectBrochureAdminSection';
import CareersAdminSection from './CareersAdminSection';
import AwardsAdminSection from './AwardsAdminSection';
import TestimonialsAdminSection from './TestimonialsAdminSection';
import SiteExtrasAdminSection from './SiteExtrasAdminSection';
import {
  clearStoredAdminToken,
  createGalleryCategory,
  deleteGalleryCategory,
  deleteGalleryItem,
  fetchGalleryFeed,
  getStoredAdminToken,
  isGalleryApiConfigured,
  loginGalleryAdmin,
  uploadGalleryImage,
  validateCmsImageFile,
  verifyGalleryAdminSession,
} from '../config/galleryApi';

const ADMIN_TABS = {
  gallery: {
    id: 'gallery',
    label: 'Gallery Media',
    heading: 'Manage Gallery Categories & Images',
    previewHref: '/gallery',
    previewLabel: 'View Live Gallery →',
  },
  timeline: {
    id: 'timeline',
    label: 'Timeline Years',
    heading: 'Manage Timeline Milestones',
    previewHref: '/#timeline',
    previewLabel: 'View Live Timeline →',
  },
  blogs: {
    id: 'blogs',
    label: 'Blogs',
    heading: 'Manage Blog Articles',
    previewHref: '/blogs',
    previewLabel: 'View Live Blogs →',
  },
  progress: {
    id: 'progress',
    label: 'Progress Photos',
    heading: 'Manage Project Progress Photos',
    previewHref: '/project/sanctuary',
    previewLabel: 'View Project Page →',
  },
  projectMedia: {
    id: 'projectMedia',
    label: 'Project Media & Plans',
    heading: 'Manage Project Photos, Videos, Plans & Brochures',
    previewHref: '/project/sanctuary?tab=photos',
    previewLabel: 'View Project Page →',
  },
  brochures: {
    id: 'brochures',
    label: 'Project Brochures',
    heading: 'Manage Project Brochures',
    previewHref: '/project/sanctuary?tab=brochure',
    previewLabel: 'View Project Brochure →',
  },
  careers: {
    id: 'careers',
    label: 'Careers',
    heading: 'Manage Career Openings',
    previewHref: '/careers',
    previewLabel: 'View Live Careers →',
  },
  awards: {
    id: 'awards',
    label: 'Awards',
    heading: 'Manage Awards & Recognitions',
    previewHref: '/awards',
    previewLabel: 'View Live Awards →',
  },
  testimonials: {
    id: 'testimonials',
    label: 'Testimonials',
    heading: 'Manage Customer Testimonials',
    previewHref: '/#testimonials',
    previewLabel: 'View Testimonials →',
  },
  extras: {
    id: 'extras',
    label: 'Upcoming & FAQs',
    heading: 'Manage Upcoming Projects & Company FAQs',
    previewHref: '/about-company#faqs',
    previewLabel: 'View Live FAQs →',
  },
};

const ADMIN_SECTION_COMPONENTS = {
  timeline: TimelineAdminSection,
  blogs: BlogAdminSection,
  progress: ProjectProgressAdminSection,
  projectMedia: ProjectMediaAdminSection,
  brochures: ProjectBrochureAdminSection,
  careers: CareersAdminSection,
  awards: AwardsAdminSection,
  testimonials: TestimonialsAdminSection,
  extras: SiteExtrasAdminSection,
};

export default function GalleryAdmin() {
  const configured = isGalleryApiConfigured();
  const [checkingSession, setCheckingSession] = useState(configured);
  const [admin, setAdmin] = useState(null);
  const [activeTab, setActiveTab] = useState('gallery');
  const activeTabMeta = ADMIN_TABS[activeTab] || ADMIN_TABS.gallery;

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Dashboard data state
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeFilter, setActiveFilter] = useState('ALL WORKS');
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });

  // Upload state
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Category creation state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [deletingItemId, setDeletingItemId] = useState(null);

  const loadFeed = async () => {
    setLoadingFeed(true);
    try {
      const { categories: cats, items: cmsItems } = await fetchGalleryFeed();
      setCategories(cats);
      setItems(cmsItems);
      setSelectedCategoryId((prev) => {
        if (prev && cats.some((c) => String(c.id) === String(prev))) return prev;
        return cats[0] ? String(cats[0].id) : '';
      });
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.message || 'Failed to load gallery data.' });
    } finally {
      setLoadingFeed(false);
    }
  };

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const token = getStoredAdminToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }

    verifyGalleryAdminSession(token)
      .then((verifiedAdmin) => {
        if (!active) return;
        if (verifiedAdmin) {
          setAdmin(verifiedAdmin);
          loadFeed();
        } else {
          clearStoredAdminToken();
        }
      })
      .catch(() => {
        if (active) clearStoredAdminToken();
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [configured]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const res = await loginGalleryAdmin({ email: email.trim(), password });
      setAdmin(res?.admin || { email: email.trim() });
      setPassword('');
      await loadFeed();
    } catch (err) {
      setLoginError(err.message || 'Sign in failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = () => {
    clearStoredAdminToken();
    setAdmin(null);
    setItems([]);
    setCategories([]);
    setStatusBanner({ type: '', text: '' });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateCmsImageFile(file);
    if (validationError) {
      setStatusBanner({ type: 'error', text: validationError });
      e.target.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setStatusBanner({ type: '', text: '' });
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setStatusBanner({ type: '', text: '' });

    if (!selectedCategoryId) {
      setStatusBanner({ type: 'error', text: 'Please select a category.' });
      return;
    }
    if (!selectedFile) {
      setStatusBanner({ type: 'error', text: 'Please choose an image to upload.' });
      return;
    }

    setIsUploading(true);
    try {
      await uploadGalleryImage({
        file: selectedFile,
        categoryId: selectedCategoryId,
        title: title.trim(),
      });
      setTitle('');
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl('');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
      setStatusBanner({ type: 'success', text: 'Image uploaded and published to the gallery.' });
      await loadFeed();
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.message || 'Upload failed.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const cleaned = newCategoryName.trim();
    if (!cleaned) return;
    setStatusBanner({ type: '', text: '' });
    setIsAddingCategory(true);
    try {
      const created = await createGalleryCategory(cleaned);
      setNewCategoryName('');
      setStatusBanner({ type: 'success', text: `Category "${created?.name || cleaned.toUpperCase()}" added.` });
      await loadFeed();
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.message || 'Could not create category.' });
    } finally {
      setIsAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    setStatusBanner({ type: '', text: '' });
    try {
      await deleteGalleryCategory(cat.id);
      if (activeFilter === cat.name) setActiveFilter('ALL WORKS');
      setStatusBanner({ type: 'success', text: `Category "${cat.name}" removed.` });
      await loadFeed();
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.message || 'Could not remove category.' });
    }
  };

  const handleDeleteItem = async (item) => {
    setStatusBanner({ type: '', text: '' });
    setDeletingItemId(item.dbId);
    try {
      await deleteGalleryItem(item.dbId);
      setStatusBanner({ type: 'success', text: 'Gallery image removed.' });
      await loadFeed();
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.message || 'Failed to delete image.' });
    } finally {
      setDeletingItemId(null);
    }
  };

  const filteredItems = activeFilter === 'ALL WORKS'
    ? items
    : items.filter((item) => item.category === activeFilter);

  return (
    <div className="min-h-screen bg-bg text-ink font-body flex flex-col">
      {/* Admin Top Bar */}
      <header className="bg-[#07294A] text-white border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link href="/" className="inline-block shrink-0">
              <img
                src={assetSrc(logoImg)}
                alt="Northstar Homes"
                className="h-9 sm:h-10 w-auto object-contain brightness-0 invert"
              />
            </Link>
            <div className="h-6 w-px bg-white/20" />
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#4FA3E3] font-semibold block">
                Northstar CMS
              </span>
              <h1 className="text-[15px] sm:text-[18px] font-medium text-white !text-white leading-tight">
                Full Website CMS Portal
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Link
              href={activeTabMeta.previewHref}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[12px] tracking-[0.12em] uppercase font-medium transition-colors"
            >
              {activeTabMeta.previewLabel}
            </Link>
            {admin && (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 rounded-lg border border-white/25 hover:bg-white hover:text-[#07294A] text-white text-[12px] tracking-[0.12em] uppercase font-medium transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-10 py-8 sm:py-14">
        {!configured ? (
          <div className="max-w-[640px] mx-auto bg-white border border-line rounded-2xl p-8 sm:p-10 shadow-sm">
            <p className="text-[11px] uppercase tracking-[0.22em] text-accent font-semibold mb-2">
              Backend Not Connected Yet
            </p>
            <h2 className="text-[26px] font-normal text-ink mb-3">
              Connect Your GoDaddy Gallery API
            </h2>
            <p className="text-[14.5px] text-muted leading-relaxed mb-5">
              This admin portal is ready. Once you upload the PHP + MySQL backend to your GoDaddy Web Hosting and set{' '}
              <code className="px-1.5 py-0.5 rounded bg-soft text-ink text-[13px]">VITE_GALLERY_API_URL</code> in{' '}
              <code className="px-1.5 py-0.5 rounded bg-soft text-ink text-[13px]">.env.local</code> or deploy the
              frontend to GoDaddy hosting, admin login and live uploads will activate here automatically.
            </p>
            <div className="p-4 rounded-xl bg-soft border border-line text-[13px] text-ink">
              Existing built-in items on <Link href="/gallery" className="text-accent font-semibold underline">/gallery</Link>{' '}
              continue displaying normally in the meantime.
            </div>
          </div>
        ) : checkingSession ? (
          <div className="max-w-[440px] mx-auto bg-white border border-line rounded-2xl p-10 text-center shadow-sm">
            <p className="text-[14px] text-muted">Checking admin session...</p>
          </div>
        ) : !admin ? (
          <div className="max-w-[460px] mx-auto bg-white border border-line rounded-2xl p-8 sm:p-10 shadow-sm">
            <p className="text-[11px] uppercase tracking-[0.22em] text-accent font-semibold mb-2">
              Restricted Access
            </p>
            <h2 className="text-[28px] font-normal text-ink mb-2">
              Admin Sign In
            </h2>
            <p className="text-[14px] text-muted mb-6">
              Sign in with your administrator email and password to manage gallery media, timeline milestones, and blogs.
            </p>

            {loginError && (
              <div role="alert" className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[13.5px]">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label htmlFor="admin-email" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                  Admin Email *
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@northstarhomes.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-soft/60 border border-line text-ink text-[14.5px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 pr-20 rounded-lg bg-soft/60 border border-line text-ink text-[14.5px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[11.5px] uppercase tracking-wider font-semibold text-accent hover:text-ink cursor-pointer"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3.5 rounded-lg bg-accent hover:bg-[#084E82] text-white text-[13px] tracking-[0.18em] uppercase font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {isLoggingIn ? 'Signing In...' : 'Sign In to Northstar CMS'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Signed-in info & Section Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-line">
              <div>
                <p className="text-[12px] uppercase tracking-[0.18em] text-accent font-semibold">
                  Signed in as {admin.email}
                </p>
                <h2 className="text-[28px] sm:text-[34px] font-normal text-ink mt-1">
                  {activeTabMeta.heading}
                </h2>
              </div>

              <div className="inline-flex flex-wrap p-1 rounded-xl bg-soft border border-line gap-1">
                {Object.values(ADMIN_TABS).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setStatusBanner({ type: '', text: '' });
                    }}
                    className={`px-4 py-2 rounded-lg text-[12px] tracking-[0.12em] uppercase font-semibold transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-ink hover:text-accent'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {statusBanner.text && (
              <div
                role="alert"
                className={`p-4 rounded-xl border text-[14px] ${
                  statusBanner.type === 'error'
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                {statusBanner.text}
              </div>
            )}

            {(() => {
              const SectionComponent = ADMIN_SECTION_COMPONENTS[activeTab];
              if (SectionComponent) {
                return <SectionComponent onStatusChange={setStatusBanner} />;
              }
              return null;
            })() || (
            <div className="space-y-10">

            {/* Top Grid: Upload Form + Category Manager */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Upload Image Card */}
              <div className="lg:col-span-7 bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
                <h3 className="text-[20px] font-medium text-ink mb-1">
                  Upload New Image
                </h3>
                <p className="text-[13.5px] text-muted mb-6">
                  Select a category, pick your image (JPG, PNG, WEBP up to 10 MB), and publish.
                </p>

                <form onSubmit={handleUpload} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="upload-category" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                        Category *
                      </label>
                      <select
                        id="upload-category"
                        required
                        value={selectedCategoryId}
                        onChange={(e) => setSelectedCategoryId(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg bg-soft/60 border border-line text-ink text-[14.5px] focus:outline-none focus:border-accent focus:bg-white transition-colors cursor-pointer"
                      >
                        <option value="" disabled>Select category</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="upload-title" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                        Image Title (Optional)
                      </label>
                      <input
                        id="upload-title"
                        type="text"
                        maxLength={160}
                        placeholder="e.g. Golden Valley Clubhouse"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg bg-soft/60 border border-line text-ink text-[14.5px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="gallery-image-input" className="block text-[11.5px] tracking-[0.16em] uppercase font-semibold text-ink mb-1.5">
                      Image File *
                    </label>
                    <input
                      ref={fileInputRef}
                      id="gallery-image-input"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="block w-full text-[13.5px] text-muted file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-[12px] file:font-semibold file:uppercase file:tracking-wider file:bg-soft file:text-ink hover:file:bg-line/70 cursor-pointer"
                    />
                  </div>

                  {previewUrl && (
                    <div className="rounded-xl overflow-hidden border border-line bg-soft/40 aspect-[16/9] max-h-[260px]">
                      <img src={previewUrl} alt="Upload preview" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isUploading || categories.length === 0}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-lg bg-accent hover:bg-[#084E82] text-white text-[12.5px] tracking-[0.18em] uppercase font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isUploading ? 'Uploading...' : 'Upload to Gallery'}
                  </button>
                </form>
              </div>

              {/* Manage Categories Card */}
              <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
                <h3 className="text-[20px] font-medium text-ink mb-1">
                  Categories
                </h3>
                <p className="text-[13.5px] text-muted mb-5">
                  Add new gallery filter tabs or remove empty categories.
                </p>

                <form onSubmit={handleAddCategory} className="flex gap-2.5 mb-6">
                  <input
                    type="text"
                    placeholder="New category (e.g. CLUBHOUSE)"
                    maxLength={80}
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-lg bg-soft/60 border border-line text-ink text-[14px] focus:outline-none focus:border-accent focus:bg-white transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={isAddingCategory || !newCategoryName.trim()}
                    className="px-5 py-2.5 rounded-lg bg-ink hover:bg-accent text-white text-[12px] tracking-[0.14em] uppercase font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isAddingCategory ? 'Adding...' : 'Add'}
                  </button>
                </form>

                <div className="space-y-2 max-h-[300px] overflow-y-auto thin-scrollbar pr-1">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-soft/50 border border-line"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[12.5px] font-semibold tracking-wider uppercase text-ink truncate">
                          {cat.name}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-line text-muted">
                          {cat.item_count}
                        </span>
                      </div>
                      {cat.item_count > 0 ? (
                        <span
                          title="Remove images in this category first"
                          className="text-[11px] uppercase tracking-wider font-semibold text-muted/40 cursor-not-allowed"
                        >
                          Delete
                        </span>
                      ) : (
                        <InlineDeleteButton
                          onConfirm={() => handleDeleteCategory(cat)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Uploaded CMS Items Grid */}
            <section className="bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-line">
                <div>
                  <h3 className="text-[20px] font-medium text-ink">
                    Uploaded CMS Images ({filteredItems.length})
                  </h3>
                  <p className="text-[13px] text-muted mt-0.5">
                    CMS-uploaded images are listed here. Use Built-in Gallery Media below to remove or restore default items.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {['ALL WORKS', ...categories.map((c) => c.name)].map((catName) => (
                    <button
                      key={catName}
                      type="button"
                      onClick={() => setActiveFilter(catName)}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] tracking-[0.14em] uppercase font-semibold transition-colors cursor-pointer ${
                        activeFilter === catName
                          ? 'bg-ink text-white'
                          : 'bg-soft text-muted hover:text-ink'
                      }`}
                    >
                      {catName}
                    </button>
                  ))}
                </div>
              </div>

              {loadingFeed ? (
                <p className="text-[14px] text-muted py-10 text-center">Loading CMS images...</p>
              ) : filteredItems.length === 0 ? (
                <p className="text-[14px] text-muted py-10 text-center">
                  No CMS images uploaded in this category yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {filteredItems.map((item) => (
                    <div key={item.id} className="rounded-xl border border-line overflow-hidden bg-soft/30 flex flex-col">
                      <div className="aspect-[16/10] bg-[#07294A]/10 overflow-hidden">
                        <img
                          src={item.src}
                          alt={item.title || item.category}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase tracking-[0.16em] font-semibold text-accent block">
                            {item.category}
                          </span>
                          <p className="text-[13px] font-medium text-ink truncate">
                            {item.title || 'Untitled Image'}
                          </p>
                        </div>
                        <InlineDeleteButton
                          busy={deletingItemId === item.dbId}
                          onConfirm={() => handleDeleteItem(item)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <BuiltInCmsSection
              module="gallery"
              onStatusChange={setStatusBanner}
              title="Built-in Gallery Media"
              subtitle="Default gallery photos & video shown on #gallery. Delete hides an item from the website; restore anytime."
              items={galleryMedia.map((item) => ({
                itemKey: String(item.id),
                title: item.title || 'Gallery Media',
                badge: item.category,
                meta: item.type === 'video' ? 'Built-in Video' : 'Built-in Photo',
                image: item.type === 'image' ? item.src : undefined,
              }))}
            />
            </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
