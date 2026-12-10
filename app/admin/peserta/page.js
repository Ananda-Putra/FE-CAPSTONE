'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';

const STATUS_TABS = [
  { value: '', label: 'Semua' },
  { value: 'menunggu_bayar', label: 'Menunggu Bayar' },
  { value: 'lunas', label: 'Lunas' },
  { value: 'batal', label: 'Batal' },
  { value: 'kadaluarsa', label: 'Kadaluarsa' },
];

const STATUS_STYLE = {
  menunggu_bayar: {
    label: 'Menunggu Bayar',
    badge: 'bg-[#fff4e5] text-orange',
  },
  lunas: {
    label: 'Lunas',
    badge: 'bg-[#e6f6ee] text-[#1f7a4d]',
  },
  batal: {
    label: 'Batal',
    badge: 'bg-red/10 text-red',
  },
  kadaluarsa: {
    label: 'Kadaluarsa',
    badge: 'bg-[#f3f4f6] text-textGray',
  },
};

function formatTanggalWaktu(val) {
  if (!val) return '-';
  return new Date(val).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatWaNumber(wa) {
  if (!wa) return '';
  const digits = String(wa).replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

function PesertaContent() {
  const searchParams = useSearchParams();
  const initialEventId = searchParams.get('event_id') || '';

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [loadingEvents, setLoadingEvents] = useState(true);

  const [subjects, setSubjects] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState('');

  const [registrations, setRegistrations] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 1. Ambil daftar event untuk dropdown
  useEffect(() => {
    let active = true;
    setLoadingEvents(true);

    apiFetch('/admin/events?page=1')
      .then((data) => {
        if (!active) return;
        const list = data?.events || [];
        setEvents(list);
        if (!initialEventId && list.length > 0) {
          setSelectedEventId(String(list[0].id));
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.status !== 404) {
          setError(err.message || 'Gagal memuat daftar event.');
        }
      })
      .finally(() => {
        if (active) setLoadingEvents(false);
      });

    return () => {
      active = false;
    };
  }, [initialEventId]);

  // 2. Ambil daftar mata pelajaran saat event dipilih
  useEffect(() => {
    if (!selectedEventId) {
      setSubjects([]);
      return;
    }

    let active = true;
    apiFetch(`/admin/events/${selectedEventId}/subjects`)
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : data?.subjects || [];
        setSubjects(list);
      })
      .catch(() => {
        if (active) setSubjects([]);
      });

    return () => {
      active = false;
    };
  }, [selectedEventId]);

  // 3. Ambil daftar peserta berdasarkan event & filter
  const loadRegistrations = useCallback(async () => {
    if (!selectedEventId) {
      setRegistrations([]);
      setMeta({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
      return;
    }

    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      if (statusFilter) params.set('status', statusFilter);
      if (subjectFilter) params.set('subject_id', subjectFilter);
      if (searchQuery) params.set('q', searchQuery);

      const data = await apiFetch(`/admin/events/${selectedEventId}/registrations?${params.toString()}`);
      setRegistrations(data?.registrations || []);
      setMeta(data?.meta || { current_page: 1, last_page: 1, per_page: 20, total: 0 });
    } catch (err) {
      if (err.status === 404) {
        setRegistrations([]);
        setMeta({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
      } else {
        setError(err.message || 'Gagal memuat data peserta.');
      }
    } finally {
      setLoading(false);
    }
  }, [selectedEventId, page, statusFilter, subjectFilter, searchQuery]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  }

  function handleResetSearch() {
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold text-pink mb-1">Manajemen</p>
          <h1 className="font-serif-custom text-2xl font-semibold">Peserta Event</h1>
        </div>

        {/* Pemilih Event */}
        <div className="w-full sm:w-80">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-textGray mb-1 font-body">
            Pilih Event
          </label>
          <select
            value={selectedEventId}
            disabled={loadingEvents || events.length === 0}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setSubjectFilter('');
              setPage(1);
            }}
            className="w-full border border-border rounded-[3px] px-3 py-2 text-sm font-body bg-white focus:outline-none focus:border-purpleDark"
          >
            {loadingEvents && <option value="">Memuat event...</option>}
            {!loadingEvents && events.length === 0 && <option value="">Belum ada event</option>}
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.judul}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bar Filter: Status, Mata Pelajaran & Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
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

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full md:w-auto">
          {subjects.length > 0 && (
            <select
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setPage(1);
              }}
              className="border border-border rounded-[3px] px-3 py-1.5 text-xs font-body bg-white focus:outline-none focus:border-purpleDark"
            >
              <option value="">Semua Mapel</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.nama}
                </option>
              ))}
            </select>
          )}

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1 md:flex-initial">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama, sekolah, atau kode..."
              className="w-full md:w-60 border border-border rounded-[3px] px-3 py-1.5 text-xs font-body bg-white focus:outline-none focus:border-purpleDark"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-[3px] bg-purpleDark text-white text-xs font-body font-semibold hover:opacity-90 cursor-pointer"
            >
              Cari
            </button>
            {searchQuery && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="px-2.5 py-1.5 rounded-[3px] border border-border bg-white text-xs font-body text-textGray hover:bg-[#fafafa] cursor-pointer"
              >
                Reset
              </button>
            )}
          </form>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}

      {/* Tabel Peserta */}
      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat data peserta...</p>
        ) : !selectedEventId ? (
          <p className="p-6 text-sm text-textGray font-body">Silakan pilih event terlebih dahulu.</p>
        ) : registrations.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">Belum ada peserta pada filter yang dipilih.</p>
        ) : (
          <table className="w-full min-w-[900px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Kode Daftar</th>
                <th className="py-3 px-4 font-semibold">Peserta</th>
                <th className="py-3 px-4 font-semibold">Orang Tua & WhatsApp</th>
                <th className="py-3 px-4 font-semibold">Mata Pelajaran</th>
                <th className="py-3 px-4 font-semibold">Nilai / Rank</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {registrations.map((reg) => {
                const statusInfo = STATUS_STYLE[reg.status] || {
                  label: reg.status,
                  badge: 'bg-[#f3f4f6] text-textGray',
                };
                const waClean = formatWaNumber(reg.no_whatsapp);

                return (
                  <tr key={reg.id} className="hover:bg-[#fcfcfc]">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-[3px] bg-sidebarActive text-purpleDark text-xs font-semibold">
                        {reg.kode}
                      </span>
                      <p className="text-[11px] text-textGray mt-1">{formatTanggalWaktu(reg.created_at)}</p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#1f1f1f]">{reg.nama_lengkap}</p>
                      <p className="text-xs text-textGray">
                        {reg.asal_sekolah} {reg.jenjang ? `• ${reg.jenjang}` : ''}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="text-xs font-semibold text-[#1f1f1f]">{reg.nama_orang_tua || '-'}</p>
                      {waClean ? (
                        <a
                          href={`https://wa.me/${waClean}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-teal hover:underline"
                        >
                          +{waClean}
                        </a>
                      ) : (
                        <span className="text-xs text-textGray">-</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[#1f1f1f] whitespace-nowrap">
                      {reg.subject?.nama || '-'}
                    </td>

                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      {reg.nilai ? (
                        <div>
                          <span className="font-semibold text-[#1f1f1f]">{reg.nilai.nilai}</span>
                          {reg.nilai.rank != null && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded-[3px] bg-[#fff4e5] text-orange text-[11px] font-semibold">
                              Rank #{reg.nilai.rank}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-textGray">-</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-[3px] text-[11px] font-semibold uppercase ${statusInfo.badge}`}
                      >
                        {statusInfo.label}
                      </span>
                      {reg.status === 'lunas' && reg.paid_at && (
                        <p className="text-[11px] text-textGray mt-1">Lunas: {formatTanggalWaktu(reg.paid_at)}</p>
                      )}
                      {reg.status === 'menunggu_bayar' && reg.expired_at && (
                        <p className="text-[11px] text-textGray mt-1">Batas: {formatTanggalWaktu(reg.expired_at)}</p>
                      )}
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
            Halaman {meta.current_page} dari {meta.last_page} (Total {meta.total} peserta)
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

export default function PesertaPage() {
  return (
    <Suspense fallback={<p className="text-sm text-textGray font-body">Memuat halaman peserta...</p>}>
      <PesertaContent />
    </Suspense>
  );
}