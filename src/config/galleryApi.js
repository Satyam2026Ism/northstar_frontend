const TOKEN_STORAGE_KEY = 'northstar_gallery_admin_token';
export const MAX_CMS_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_CMS_MEDIA_BYTES = 50 * 1024 * 1024;
const ALLOWED_CMS_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_CMS_MEDIA_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export function validateCmsImageFile(file) {
  if (!file) return 'Please choose an image file.';
  if (!ALLOWED_CMS_IMAGE_TYPES.has(file.type)) {
    return 'Only JPG, PNG, and WEBP image files are allowed.';
  }
  if (file.size > MAX_CMS_IMAGE_BYTES) {
    return 'Image must be 10 MB or smaller.';
  }
  return '';
}

export function validateCmsMediaFile(file, { allowPdf = true } = {}) {
  if (!file) return 'Please choose a file.';
  const allowed = allowPdf ? ALLOWED_CMS_MEDIA_TYPES : ALLOWED_CMS_IMAGE_TYPES;
  const maxBytes = allowPdf ? MAX_CMS_MEDIA_BYTES : MAX_CMS_IMAGE_BYTES;
  const isPdfByExt = allowPdf && String(file.name || '').toLowerCase().endsWith('.pdf') && !file.type;
  if (!allowed.has(file.type) && !isPdfByExt) {
    return allowPdf
      ? 'Only JPG, PNG, WEBP images or PDF files are allowed.'
      : 'Only JPG, PNG, and WEBP image files are allowed.';
  }
  if (file.size > maxBytes) {
    return allowPdf ? 'File must be 50 MB or smaller.' : 'Image must be 10 MB or smaller.';
  }
  return '';
}

const DEFAULT_SERVER_GALLERY_API_URL = 'https://northstar-backend-esq4.onrender.com';

const ENV_GALLERY_API_URL = (process.env.NEXT_PUBLIC_GALLERY_API_URL || '')
  .trim()
  .replace(/\/+$/, '');

function resolveGalleryApiUrl() {
  if (typeof window === 'undefined') {
    return (
      (process.env.GALLERY_API_URL || '').trim().replace(/\/+$/, '') ||
      ENV_GALLERY_API_URL ||
      DEFAULT_SERVER_GALLERY_API_URL
    );
  }
  if (ENV_GALLERY_API_URL) {
    return ENV_GALLERY_API_URL;
  }
  return '/gallery-api';
}

export const GALLERY_API_URL = resolveGalleryApiUrl();

export function isGalleryApiConfigured() {
  return Boolean(GALLERY_API_URL);
}

/**
 * Posts a form payload (FormData or JSON) to the backend endpoint and returns parsed JSON.
 */
export async function submitApiForm(
  path,
  fetchOptions = {},
  fallbackError = 'Unable to submit your request right now. Please try again.'
) {
  if (!GALLERY_API_URL) {
    throw new Error(
      'API endpoint is not configured. Set VITE_GALLERY_API_URL in .env.local or your deployment environment.'
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${GALLERY_API_URL}${normalizedPath}`, {
    method: 'POST',
    ...fetchOptions,
  });

  let result = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(
        result?.error ||
          `Submission endpoint was not found at ${GALLERY_API_URL}${normalizedPath}. Verify VITE_GALLERY_API_URL or your backend route.`
      );
    }
    throw new Error(result?.error || fallbackError);
  }

  return result;
}

export function getStoredAdminToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export function clearStoredAdminToken() {
  setStoredAdminToken('');
}

async function apiRequest(path, { method = 'GET', body, token, isFormData = false } = {}) {
  if (!GALLERY_API_URL) {
    throw new Error('Gallery backend URL is not configured yet (set NEXT_PUBLIC_GALLERY_API_URL).');
  }

  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers['X-Auth-Token'] = token;
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const fetchOptions = {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  };
  if (method === 'GET') {
    fetchOptions.cache = 'no-store';
  }

  const res = await fetch(`${GALLERY_API_URL}${path}`, fetchOptions);

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status}).`);
    err.status = res.status;
    throw err;
  }

  return data;
}

export async function fetchGalleryFeed() {
  const [catRes, itemRes] = await Promise.all([
    apiRequest('/categories'),
    apiRequest('/gallery'),
  ]);
  return {
    categories: catRes?.categories || [],
    items: itemRes?.items || [],
  };
}

export async function loginGalleryAdmin({ email, password }) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (data?.token) {
    setStoredAdminToken(data.token);
  }
  return data;
}

export async function verifyGalleryAdminSession(token = getStoredAdminToken()) {
  if (!token) return null;
  const data = await apiRequest('/auth/me', { token });
  return data?.admin || null;
}

export async function createGalleryCategory(name, token = getStoredAdminToken()) {
  const data = await apiRequest('/categories', {
    method: 'POST',
    body: { name },
    token,
  });
  return data?.category;
}

export async function deleteGalleryCategory(id, token = getStoredAdminToken()) {
  return apiRequest(`/categories/${id}`, {
    method: 'DELETE',
    token,
  });
}

export async function uploadGalleryImage({ file, categoryId, title = '' }, token = getStoredAdminToken()) {
  const formData = new FormData();
  formData.append('category_id', String(categoryId));
  formData.append('title', title);
  formData.append('image', file);

  const data = await apiRequest('/gallery', {
    method: 'POST',
    body: formData,
    token,
    isFormData: true,
  });
  return data?.item;
}

export async function deleteGalleryItem(dbId, token = getStoredAdminToken()) {
  return apiRequest(`/gallery/${dbId}`, {
    method: 'DELETE',
    token,
  });
}

function buildFieldsPayload(fields, file = null) {
  if (!file) return fields;
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, String(value ?? ''));
  }
  formData.append('image', file);
  return formData;
}

function normalizeTimelineFields({ year, title, description, projectHref = '' }) {
  return {
    year: String(year || '').trim(),
    title: String(title || '').trim(),
    description: String(description || '').trim(),
    projectHref: String(projectHref || '').trim(),
  };
}

export async function fetchTimelineMilestones() {
  const data = await apiRequest('/timeline');
  return data?.milestones || [];
}

export async function createTimelineMilestone(payload, token = getStoredAdminToken()) {
  const body = buildFieldsPayload(normalizeTimelineFields(payload), payload.file);
  const data = await apiRequest('/timeline', {
    method: 'POST',
    body,
    token,
    isFormData: true,
  });
  return data?.milestone;
}

export async function updateTimelineMilestone(dbId, payload, token = getStoredAdminToken()) {
  const hasFile = Boolean(payload.file);
  const body = buildFieldsPayload(normalizeTimelineFields(payload), payload.file);
  const data = await apiRequest(`/timeline/${dbId}`, {
    method: 'PATCH',
    body,
    token,
    isFormData: hasFile,
  });
  return data?.milestone;
}

export async function deleteTimelineMilestone(dbId, token = getStoredAdminToken()) {
  return apiRequest(`/timeline/${dbId}`, {
    method: 'DELETE',
    token,
  });
}

function normalizeBlogFields({ title, slug = '', publishedDate = '', category = '', excerpt = '', content = '' }) {
  return {
    title: String(title || '').trim(),
    slug: String(slug || '').trim(),
    publishedDate: String(publishedDate || '').trim(),
    category: String(category || '').trim(),
    excerpt: String(excerpt || '').trim(),
    content: String(content || '').trim(),
  };
}

export async function fetchBlogPosts() {
  const data = await apiRequest('/blogs');
  return data?.posts || [];
}

export async function createBlogPost(payload, token = getStoredAdminToken()) {
  const body = buildFieldsPayload(normalizeBlogFields(payload), payload.file);
  const data = await apiRequest('/blogs', {
    method: 'POST',
    body,
    token,
    isFormData: true,
  });
  return data?.post;
}

export async function updateBlogPost(dbId, payload, token = getStoredAdminToken()) {
  const hasFile = Boolean(payload.file);
  const body = buildFieldsPayload(normalizeBlogFields(payload), payload.file);
  const data = await apiRequest(`/blogs/${dbId}`, {
    method: 'PATCH',
    body,
    token,
    isFormData: hasFile,
  });
  return data?.post;
}

export async function deleteBlogPost(dbId, token = getStoredAdminToken()) {
  return apiRequest(`/blogs/${dbId}`, {
    method: 'DELETE',
    token,
  });
}

async function createCmsResource(path, fields, file, resultKey, token = getStoredAdminToken()) {
  const hasFile = Boolean(file);
  const body = buildFieldsPayload(fields, file);
  const data = await apiRequest(path, {
    method: 'POST',
    body,
    token,
    isFormData: hasFile,
  });
  return data?.[resultKey];
}

async function updateCmsResource(path, dbId, fields, file, resultKey, token = getStoredAdminToken()) {
  const hasFile = Boolean(file);
  const body = buildFieldsPayload(fields, file);
  const data = await apiRequest(`${path}/${dbId}`, {
    method: 'PATCH',
    body,
    token,
    isFormData: hasFile,
  });
  return data?.[resultKey];
}

async function deleteCmsResource(path, dbId, token = getStoredAdminToken()) {
  return apiRequest(`${path}/${dbId}`, {
    method: 'DELETE',
    token,
  });
}

function normalizeProgressFields(payload) {
  return {
    projectId: payload.projectId ?? '',
    caption: payload.caption ?? '',
    progressDate: payload.progressDate ?? payload.date ?? '',
  };
}

export async function fetchProjectProgressPhotos(projectId = '') {
  const suffix = projectId ? `?projectId=${encodeURIComponent(projectId)}` : '';
  const data = await apiRequest(`/project-progress${suffix}`);
  return data?.photos || [];
}

export async function createProjectProgressPhoto(payload, token = getStoredAdminToken()) {
  return createCmsResource('/project-progress', normalizeProgressFields(payload), payload.file, 'photo', token);
}

export async function updateProjectProgressPhoto(dbId, payload, token = getStoredAdminToken()) {
  return updateCmsResource('/project-progress', dbId, normalizeProgressFields(payload), payload.file, 'photo', token);
}

export async function deleteProjectProgressPhoto(dbId, token = getStoredAdminToken()) {
  return deleteCmsResource('/project-progress', dbId, token);
}

export async function fetchCareerOpenings(activeOnly = false) {
  const suffix = activeOnly ? '?activeOnly=true' : '';
  const data = await apiRequest(`/careers/openings${suffix}`);
  return data?.openings || [];
}

export async function createCareerOpening(payload, token = getStoredAdminToken()) {
  return createCmsResource('/careers/openings', payload, null, 'opening', token);
}

export async function updateCareerOpening(dbId, payload, token = getStoredAdminToken()) {
  return updateCmsResource('/careers/openings', dbId, payload, null, 'opening', token);
}

export async function deleteCareerOpening(dbId, token = getStoredAdminToken()) {
  return deleteCmsResource('/careers/openings', dbId, token);
}

function normalizeAwardFields(payload) {
  return {
    year: payload.year ?? '',
    title: payload.title ?? '',
    recipient: payload.recipient ?? '',
    organization: payload.organization ?? '',
  };
}

export async function fetchAwards() {
  const data = await apiRequest('/awards');
  return data?.awards || [];
}

export async function createAward(payload, token = getStoredAdminToken()) {
  return createCmsResource('/awards', normalizeAwardFields(payload), payload.file, 'award', token);
}

export async function updateAward(dbId, payload, token = getStoredAdminToken()) {
  return updateCmsResource('/awards', dbId, normalizeAwardFields(payload), payload.file, 'award', token);
}

export async function deleteAward(dbId, token = getStoredAdminToken()) {
  return deleteCmsResource('/awards', dbId, token);
}

export async function fetchTestimonials() {
  const data = await apiRequest('/testimonials');
  return data?.testimonials || [];
}

export async function createTestimonial(payload, token = getStoredAdminToken()) {
  return createCmsResource('/testimonials', payload, null, 'testimonial', token);
}

export async function updateTestimonial(dbId, payload, token = getStoredAdminToken()) {
  return updateCmsResource('/testimonials', dbId, payload, null, 'testimonial', token);
}

export async function deleteTestimonial(dbId, token = getStoredAdminToken()) {
  return deleteCmsResource('/testimonials', dbId, token);
}

export async function fetchUpcomingProjects() {
  const data = await apiRequest('/upcoming-projects');
  return data?.projects || [];
}

export async function createUpcomingProject(payload, token = getStoredAdminToken()) {
  return createCmsResource('/upcoming-projects', payload, null, 'project', token);
}

export async function updateUpcomingProject(dbId, payload, token = getStoredAdminToken()) {
  return updateCmsResource('/upcoming-projects', dbId, payload, null, 'project', token);
}

export async function deleteUpcomingProject(dbId, token = getStoredAdminToken()) {
  return deleteCmsResource('/upcoming-projects', dbId, token);
}

export async function fetchFaqs() {
  const data = await apiRequest('/faqs');
  return data?.faqs || [];
}

export async function createFaq(payload, token = getStoredAdminToken()) {
  return createCmsResource('/faqs', payload, null, 'faq', token);
}

export async function updateFaq(dbId, payload, token = getStoredAdminToken()) {
  return updateCmsResource('/faqs', dbId, payload, null, 'faq', token);
}

export async function deleteFaq(dbId, token = getStoredAdminToken()) {
  return deleteCmsResource('/faqs', dbId, token);
}

export async function fetchHiddenCmsItems(module = '') {
  const suffix = module ? `?module=${encodeURIComponent(module)}` : '';
  const data = await apiRequest(`/hidden-items${suffix}`);
  return data?.items || [];
}

export async function fetchHiddenKeySet(module) {
  try {
    const items = await fetchHiddenCmsItems(module);
    return new Set(items.map((item) => String(item.itemKey)));
  } catch {
    return new Set();
  }
}

export async function hideBuiltInCmsItem(module, itemKey, token = getStoredAdminToken()) {
  return createCmsResource('/hidden-items', { module, itemKey: String(itemKey) }, null, 'item', token);
}

export async function restoreBuiltInCmsItem(dbId, token = getStoredAdminToken()) {
  return deleteCmsResource('/hidden-items', dbId, token);
}

function normalizeProjectMediaFields(payload) {
  return {
    projectId: payload.projectId ?? '',
    section: payload.section ?? '',
    title: payload.title ?? '',
    subtitle: payload.subtitle ?? '',
    mediaUrl: payload.mediaUrl ?? '',
    sortOrder: payload.sortOrder ?? 0,
  };
}

export async function fetchProjectMediaItems(projectId = '', section = '') {
  const params = new URLSearchParams();
  if (projectId) params.set('projectId', projectId);
  if (section) params.set('section', section);
  const query = params.toString();
  const data = await apiRequest(`/project-media${query ? `?${query}` : ''}`);
  return data?.items || [];
}

export async function createProjectMediaItem(payload, token = getStoredAdminToken()) {
  return createCmsResource(
    '/project-media',
    normalizeProjectMediaFields(payload),
    payload.file || null,
    'item',
    token
  );
}

export async function updateProjectMediaItem(dbId, payload, token = getStoredAdminToken()) {
  return updateCmsResource(
    '/project-media',
    dbId,
    normalizeProjectMediaFields(payload),
    payload.file || null,
    'item',
    token
  );
}

export async function deleteProjectMediaItem(dbId, token = getStoredAdminToken()) {
  return deleteCmsResource('/project-media', dbId, token);
}
