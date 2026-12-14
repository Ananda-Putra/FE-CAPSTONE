'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function useCatalog(resource, page, query = '') {
  const [result, setResult] = useState(null);
  const params = new URLSearchParams({ page: String(page) });
  if (query) params.set('q', query);
  const path = `/${resource}?${params}`;

  useEffect(() => {
    let active = true;
    apiFetch(path)
      .then((res) => {
        if (!active) return;
        // apiFetch sudah membuka data Laravel menjadi { events, meta } atau { books, meta }.
        const items = Array.isArray(res) ? res : res?.[resource] ?? res?.data;
        if (!Array.isArray(items)) throw new Error('Format daftar katalog tidak sesuai.');
        const meta = res.meta ?? res;
        setResult({
          path,
          items,
          meta: { current_page: meta.current_page ?? page, last_page: meta.last_page ?? 1 },
        });
      })
      .catch((err) => {
        if (active) setResult({ path, error: err.message || 'Gagal memuat katalog.' });
      });

    return () => { active = false; };
  }, [path, resource, page]);

  const loading = result?.path !== path;
  return {
    loading,
    items: result?.items ?? [],
    meta: result?.meta ?? { current_page: page, last_page: 1 },
    error: loading ? '' : result.error,
  };
}
