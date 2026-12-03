const TOKEN_STORAGE_KEY = 'northstar_gallery_admin_token';

const ENV_GALLERY_API_URL = (import.meta.env.VITE_GALLERY_API_URL || '')
  .trim()
  .replace(/\/+$/, '');

function resolveGalleryApiUrl() {
  if (ENV_GALLERY_API_URL) {
    return ENV_GALLERY_API_URL;
  }
  return import.meta.env.PROD ? '/gallery-api' : '';
}

export const GALLERY_API_URL = resolveGalleryApiUrl();

export function isGalleryApiConfigured() {
  return Boolean(GALLERY_API_URL);
}

/**
 * Posts a form payload (FormData or JSON) to a backend PHP endpoint and returns parsed JSON.
 */
export async function submitApiForm(
  path,
  fetchOptions = {},
  fallbackError = 'Unable to submit your request right now. Please try again.'
) {
  if (!GALLERY_API_URL) {
    throw new Error(
      'API endpoint is not configured. Set VITE_GALLERY_API_URL in .env.local or build for GoDaddy hosting.'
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
        'Submission endpoint was not found on the server. Ensure the latest api/index.php is uploaded to gallery-api/.'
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
    throw new Error('Gallery backend URL is not configured yet (set VITE_GALLERY_API_URL).');
  }

  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers['X-Auth-Token'] = token;
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${GALLERY_API_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status}).`);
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
