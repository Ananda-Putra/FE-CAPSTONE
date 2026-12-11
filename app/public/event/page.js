'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function formatTanggal(val) {
  if (!val) return '-';
  return new Date(val).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatRentangTanggal(mulai, selesai) {
  if (!mulai && !selesai) return '-';
  if (mulai && !selesai) return formatTanggal(mulai);
  if (!mulai && selesai) return formatTanggal(selesai);
  const tglMulai = formatTanggal(mulai);
  const tglSelesai = formatTanggal(selesai);
  return tglMulai === tglSelesai ? tglMulai : `${tglMulai} - ${tglSelesai}`;
}

function getEventBadge(event) {
  if (event.bisa_daftar) {
    return { label: 'BERLANGSUNG', cls: 'bg-plum text-white' };
  }
  if (event.status === 'buka') {
    return { label: 'SEGERA DIBUKA', cls: 'bg-garis text-muted' };
  }
  if (event.status === 'selesai') {
    return { label: 'SELESAI', cls: 'bg-magenta text-white' };
  }
  return { label: 'DITUTUP', cls: 'bg-garis text-muted' };
}

export default function EventCatalogPage() {
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/events?page=${page}`);
      const list = Array.isArray(res) ? res : res?.data || [];
      setEvents(list);

      if (!Array.isArray(res) && res?.last_page) {
        setMeta({
          current_page: res.current_page || 1,
          last_page: res.last_page || 1,
          total: res.total ?? list.length,
        });
      } else {
        setMeta({ current_page: 1, last_page: 1, total: list.length });
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar event.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  return (
    <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
      <header className="mb-9">
        <span className="font-serif-custom italic text-magenta text-[18px] leading-none block mb-2">
          Event
        </span>
        <h1 className="font-serif-custom text-[32px] sm:text-[44px] font-semibold text-plum tracking-[-0.01em] mb-2 leading-[1.08]">
          Sedang Berlangsung
        </h1>
        <p className="text-muted text-[14px] leading-[1.75]">
          Pilih event yang ingin kamu ikuti lalu selesaikan pendaftaran
        </p>
      </header>

      {error && (
        <div className="min-h-12 mb-6 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Memuat daftar event...</p>
      ) : events.length === 0 ? (
        <div className="border border-garis rounded-none p-12 text-center text-sm text-muted">
          Belum ada event yang tersedia saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {events.map((ev) => {
            const badge = getEventBadge(ev);
            const eventHref = `/public/event/${ev.slug || ev.id}`;
            return (
              <article
                key={ev.id}
                className="bg-white rounded-none relative overflow-hidden flex flex-col border border-garis shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-1px_rgba(0,0,0,0.03)] hover:-translate-y-1 hover:shadow-lg transition-all duration-200"
              >
                <div
                  className={`absolute top-3 right-3 z-10 px-3.5 py-1.5 text-[0.68rem] font-semibold tracking-[0.5px] rounded-full uppercase ${badge.cls}`}
                >
                  {badge.label}
                </div>

                <Link
                  href={eventHref}
                  className="h-48 w-full bg-gading flex items-center justify-center border-b border-garis overflow-hidden"
                >
                  {ev.poster_url ? (
                    <img
                      src={ev.poster_url}
                      alt={ev.judul}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="px-4 py-2 rounded-none bg-violet/10 text-plum font-serif-custom text-[16px] font-semibold text-center">
                      {ev.judul}
                    </div>
                  )}
                </Link>

                <div className="p-7 flex flex-col grow">
                  <Link href={eventHref}>
                    <h2 className="font-serif-custom text-[18px] sm:text-[19px] font-semibold text-plum mb-3.5 leading-[1.3] line-clamp-2">
                      {ev.judul}
                    </h2>
                  </Link>

                  <ul className="space-y-2 text-[0.8rem] text-muted mb-4">
                    <li className="flex justify-between items-center gap-2">
                      <span className="flex items-center gap-1.5 text-muted shrink-0">
                        <span className="text-xs opacity-60">📅</span> Pendaftaran
                      </span>
                      <span className="text-muted font-semibold text-right">
                        {formatRentangTanggal(ev.pendaftaran_mulai, ev.pendaftaran_selesai)}
                      </span>
                    </li>
                    <li className="flex justify-between items-center gap-2">
                      <span className="flex items-center gap-1.5 text-muted shrink-0">
                        <span className="text-xs opacity-60">📅</span> Pelaksanaan
                      </span>
                      <span className="text-muted font-semibold text-right">
                        {formatTanggal(ev.tanggal_event)}
                      </span>
                    </li>
                    <li className="flex justify-between items-center gap-2">
                      <span className="flex items-center gap-1.5 text-muted shrink-0">
                        <span className="text-xs opacity-60">📍</span> Lokasi
                      </span>
                      <span className="text-muted font-semibold text-right truncate">
                        {ev.lokasi || '-'}
                      </span>
                    </li>
                  </ul>

                  <div className="mt-auto">
                    <div className="flex justify-between items-center border-t border-garis pt-3 mb-3.5 text-[0.82rem] text-muted">
                      <span>Kuota</span>
                      <strong className="text-plum font-semibold">
                        {ev.kuota ? `${ev.kuota} Peserta` : 'Tidak Terbatas'}
                      </strong>
                    </div>

                    <Link
                      href={eventHref}
                      className="inline-flex items-center justify-center w-full bg-plum hover:bg-magenta text-white text-center py-3 rounded-none text-[0.78rem] font-semibold tracking-[0.5px] uppercase transition-colors min-h-12"
                    >
                      SELENGKAPNYA
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {meta.last_page > 1 && (
        <div className="flex items-center justify-between mt-8 text-xs text-muted">
          <span>
            Halaman {meta.current_page} dari {meta.last_page}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center justify-center min-h-12 px-3.5 py-2 border border-garis rounded-none font-semibold disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center justify-center px-3.5 py-2 border border-garis rounded-none font-semibold disabled:opacity-40 cursor-pointer min-h-12"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}