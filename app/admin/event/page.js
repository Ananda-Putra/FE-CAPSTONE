'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, getStorageUrl } from '@/lib/api';

const STATUS_TABS = [
  { value: '', label: 'Semua' },
  { value: 'draft', label: 'Draft' },
  { value: 'buka', label: 'Buka' },
  { value: 'tutup', label: 'Tutup' },
  { value: 'selesai', label: 'Selesai' },
];

const STATUS_BADGE = {
  draft: 'bg-[#f3f4f6] text-textGray',
  buka: 'bg-[#e6f6ee] text-[#1f7a4d]',
  tutup: 'bg-[#fff4e5] text-orange',
  selesai: 'bg-sidebarActive text-purpleDark',
};

function formatTanggal(val) {
  if (!val) return '-';
  return new Date(val).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatRupiah(val) {
  const num = Number(val || 0);
  return num === 0 ? 'Gratis' : `Rp ${num.toLocaleString('id-ID')}`;
}

export default function EventListPage() {
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      if (statusFilter) params.set('status', statusFilter);

      const data = await apiFetch(`/admin/events?${params.toString()}`);
      setEvents(data?.events || []);
      setMeta(data?.meta || { current_page: 1, last_page: 1, total: 0 });
    } catch (err) {
      if (err.status === 404) {
        setEvents([]);
        setMeta({ current_page: 1, last_page: 1, total: 0 });
      } else {
        setError(err.message || 'Gagal memuat daftar event.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  async function handleDelete(event) {
    if (!window.confirm(`Hapus event "${event.judul}"?`)) return;

    setDeletingId(event.id);
    setError('');
    try {
      await apiFetch(`/admin/events/${event.id}`, { method: 'DELETE' });
      loadEvents();
    } catch (err) {
      setError(err.message || 'Gagal menghapus event.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold text-pink mb-1">Manajemen</p>
          <h1 className="font-serif-custom text-2xl font-semibold">Event</h1>
        </div>

        <Link
          href="/admin/event/tambah"
          className="inline-flex items-center justify-center w-full sm:w-auto px-4 py-2 rounded-[3px] bg-purpleDark text-white text-sm font-body font-semibold hover:opacity-90"
        >
          + Tambah Event
        </Link>
      </div>

      {/* Filter Status */}
      <div className="flex flex-wrap gap-2 mb-4">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-[3px] text-xs font-body font-semibold border cursor-pointer ${
                active
                  ? 'bg-purpleDark text-white border-purpleDark'
                  : 'bg-white text-textGray border-border hover:bg-[#fafafa]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}

      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat daftar event...</p>
        ) : events.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">Belum ada event pada kategori ini.</p>
        ) : (
          <table className="w-full min-w-[860px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Event</th>
                <th className="py-3 px-4 font-semibold">Pendaftaran</th>
                <th className="py-3 px-4 font-semibold">Pelaksanaan</th>
                <th className="py-3 px-4 font-semibold">Harga</th>
                <th className="py-3 px-4 font-semibold">Peserta Lunas</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {events.map((ev) => {
                const poster = getStorageUrl(ev.poster);
                return (
                  <tr key={ev.id} className="group hover:bg-[#fcfcfc]">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {poster ? (
                          <img
                            src={poster}
                            alt={ev.judul}
                            className="w-11 h-11 rounded-[3px] object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-[3px] bg-[#f5f5f5] border border-border flex items-center justify-center text-[10px] text-textGray shrink-0">
                            No Img
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-[#1f1f1f] truncate">{ev.judul}</p>
                            {ev.slug && (
                              <span
                                title={`Slug: /${ev.slug}`}
                                className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 inline-flex items-center px-2 py-0.5 rounded-[3px] bg-sidebarActive border border-purpleDark/20 text-[11px] text-purpleDark shrink-0"
                              >
                                /{ev.slug}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-textGray truncate">{ev.lokasi}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-textGray whitespace-nowrap">
                      {formatTanggal(ev.pendaftaran_mulai)} – {formatTanggal(ev.pendaftaran_selesai)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-textGray whitespace-nowrap">
                      {formatTanggal(ev.tanggal_event)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">{formatRupiah(ev.harga)}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold">{ev.peserta_lunas ?? 0}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-[3px] text-[11px] font-semibold uppercase ${
                          STATUS_BADGE[ev.status] || STATUS_BADGE.draft
                        }`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/event/${ev.id}/edit`}
                          className="px-3 py-1 rounded-[3px] border border-border text-xs font-semibold text-purpleDark hover:bg-sidebarActive"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === ev.id}
                          onClick={() => handleDelete(ev)}
                          className="px-3 py-1 rounded-[3px] border border-red/30 text-xs font-semibold text-red hover:bg-red/10 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingId === ev.id ? '...' : 'Hapus'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {meta.last_page > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-4 text-xs font-body text-textGray">
          <span>
            Halaman {meta.current_page} dari {meta.last_page} (Total {meta.total} event)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-[3px] bg-white border border-border disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-[3px] bg-white border border-border disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}