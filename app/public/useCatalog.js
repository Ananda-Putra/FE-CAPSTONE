'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function useCatalog(resource, page, query = '') {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const params = new URLSearchParams({ page: String(page) });
  if (query) params.set('q', query);
  const path = `/${resource}?${params}`;

  useEffect(() => {
    if (!resource) return;
    let active = true;
    apiFetch(path)
      .then((res) => {
        if (!active) return;
        // apiFetch sudah membuka data Laravel menjadi { [resource]: [...], meta }.
        const items = Array.isArray(res) ? res : res?.[resource] ?? res?.data;
        if (!Array.isArray(items)) throw new Error('Format daftar tidak sesuai.');
        const meta = res.meta ?? res;
        setResult({
          path,
          items,
          meta: {
            current_page: meta.current_page ?? page,
            last_page: meta.last_page ?? 1,
            total: meta.total ?? items.length,
          },
        });
      })
      .catch((err) => {
        if (active) setResult({ path, error: err.message || 'Gagal memuat data.' });
      });

    return () => { active = false; };
  }, [path, resource, page, attempt]);

  const loading = result?.path !== path;
  return {
    loading,
    items: result?.items ?? [],
    meta: result?.meta ?? { current_page: page, last_page: 1 },
    error: loading ? '' : result.error,
    retry() {
      setResult(null);
      setAttempt((value) => value + 1);
    },
  };
}
