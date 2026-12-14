// lib/api.js
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
const BASE_URL = API_URL.replace(/\/api\/?$/, '');

function getToken() {
  if (typeof window !== 'undefined') {
    const savedToken = localStorage.getItem('token');
    if (savedToken) return savedToken;
  }
  return process.env.NEXT_PUBLIC_TEMP_ADMIN_TOKEN || '';
}

export function getStorageUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${BASE_URL}/storage/${path}`;
}

export async function apiFetch(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const token = getToken();

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(!isFormData && options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    cache: 'no-store',
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok || json.status === 'failed') {
    const err = new Error(json.message || `Gagal memuat data (${res.status})`);
    err.status = res.status;
    err.errors = json.errors || null;
    err.data = json.data ?? null;
    throw err;
  }

  if (json && typeof json === 'object' && 'current_page' in json) {
    return json;
  }

  return json.data ?? json;
}

export async function fetchPublicGalleries() {
  const res = await apiFetch('/galleries');
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.galleries)) return res.galleries;
  return Array.isArray(res?.data) ? res.data : [];
}
