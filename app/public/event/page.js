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
    return { label: 'BERLANGSUNG', cls: 'bg-[#3b0764] text-white' };
  }
  if (event.status === 'buka') {
    return { label: 'SEGERA DIBUKA', cls: 'bg-[#d1d5db] text-[#374151]' };
  }
  if (event.status === 'selesai') {
    return { label: 'SELESAI', cls: 'bg-[#f472b6] text-white' };
  }
  return { label: 'DITUTUP', cls: 'bg-[#d1d5db] text-[#374151]' };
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
    <div className="max-w-285 mx-auto px-5 pt-10 pb-20">
      <header className="mb-9">
        <span className="text-[#9333ea] text-[0.85rem] font-bold tracking-[1px] uppercase block mb-1.5">
          EVENT
        </span>
        <h1 className="text-[2.2rem] font-extrabold text-[#3b0764] tracking-[-0.5px] mb-1.5">
          Sedang Berlangsung
        </h1>
        <p className="text-[#6b7280] text-[0.95rem]">
          Pilih event yang ingin kamu ikuti lalu selesaikan pendaftaran
        </p>
      </header>

      {error && (
        <div className="mb-6 px-4 py-3 rounded-md bg-red-50 border border-red-300 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#6b7280]">Memuat daftar event...</p>
      ) : events.length === 0 ? (
        <div className="border border-[#e5e7eb] rounded-xl p-12 text-center text-sm text-[#6b7280]">
          Belum ada event yang tersedia saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {events.map((ev) => {
            const badge = getEventBadge(ev);
            return (
              <article
                key={ev.id}
                className="bg-white rounded-xl relative overflow-hidden flex flex-col border border-[#e5e7eb] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-1px_rgba(0,0,0,0.03)] hover:-translate-y-1 hover:shadow-lg transition-all duration-200"
              >
                <div
                  className={`absolute top-0 right-0 px-3.5 py-1.5 text-[0.68rem] font-extrabold tracking-[0.5px] rounded-bl-lg uppercase ${badge.cls}`}
                >
                  {badge.label}
                </div>

                <div className="h-35 flex items-center justify-center px-5 pt-6 pb-3 border-b border-[#f3f4f6]">
                  {ev.poster_url ? (
                    <img
                      src={ev.poster_url}
                      alt={ev.judul}
                      className="max-h-21.25 max-w-[80%] object-contain"
                    />
                  ) : (
                    <div className="px-4 py-2 rounded bg-[#f3e8ff] text-[#3b0764] font-extrabold text-sm text-center">
                      {ev.judul}
                    </div>
                  )}
                </div>

                <div className="p-5 flex flex-col grow">
                  <h2 className="text-[0.92rem] font-bold text-[#111827] mb-3.5 leading-[1.35] line-clamp-2">
                    {ev.judul}
                  </h2>

                  <ul className="space-y-2 text-[0.8rem] text-[#9ca3af] mb-4">
                    <li className="flex justify-between items-center gap-2">
                      <span className="flex items-center gap-1.5 text-[#9ca3af] shrink-0">
                        <span className="text-xs opacity-60">📅</span> Pendaftaran
                      </span>
                      <span className="text-[#4b5563] font-medium text-right">
                        {formatRentangTanggal(ev.pendaftaran_mulai, ev.pendaftaran_selesai)}
                      </span>
                    </li>
                    <li className="flex justify-between items-center gap-2">
                      <span className="flex items-center gap-1.5 text-[#9ca3af] shrink-0">
                        <span className="text-xs opacity-60">📅</span> Pelaksanaan
                      </span>
                      <span className="text-[#4b5563] font-medium text-right">
                        {formatTanggal(ev.tanggal_event)}
                      </span>
                    </li>
                    <li className="flex justify-between items-center gap-2">
                      <span className="flex items-center gap-1.5 text-[#9ca3af] shrink-0">
                        <span className="text-xs opacity-60">📍</span> Lokasi
                      </span>
                      <span className="text-[#4b5563] font-medium text-right truncate">
                        {ev.lokasi || '-'}
                      </span>
                    </li>
                  </ul>

                  <div className="mt-auto">
                    <div className="flex justify-between items-center border-t border-[#f3f4f6] pt-3 mb-3.5 text-[0.82rem] text-[#374151]">
                      <span>Kuota</span>
                      <strong className="text-[#111827] font-extrabold">
                        {ev.kuota ? `${ev.kuota} Peserta` : 'Tidak Terbatas'}
                      </strong>
                    </div>

                    <Link
                      href={`/public/event/${ev.slug}`}
                      className="block w-full bg-[#22123b] hover:bg-[#331b57] text-white text-center py-3 rounded-md text-[0.78rem] font-bold tracking-[0.5px] uppercase transition-colors"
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
        <div className="flex items-center justify-between mt-8 text-xs text-[#6b7280]">
          <span>
            Halaman {meta.current_page} dari {meta.last_page}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3.5 py-2 border border-[#d1d5db] rounded-sm font-bold disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="px-3.5 py-2 border border-[#d1d5db] rounded-sm font-bold disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}