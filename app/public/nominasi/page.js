'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';

function readList(response, key) {
  const items = Array.isArray(response) ? response : response?.[key] ?? response?.data;
  if (!Array.isArray(items)) throw new Error(`Format daftar ${key} tidak sesuai.`);
  return items;
}

async function fetchEventFilters(signal) {
  const first = await apiFetch('/events', { signal });
  const events = [...readList(first, 'events')];
  const lastPage = first.meta?.last_page ?? first.last_page ?? 1;
  for (let page = 2; page <= lastPage; page++) {
    const response = await apiFetch(`/events?page=${page}`, { signal });
    events.push(...readList(response, 'events'));
  }
  return events;
}

function getMedalBadge(rank) {
  const r = Number(rank);
  if (r === 1) {
    return {
      label: 'Juara 1',
      cls: 'bg-jingga/15 text-plum border-jingga/50',
    };
  }
  if (r === 2) {
    return {
      label: 'Juara 2',
      cls: 'bg-gading text-muted border-garis',
    };
  }
  if (r === 3) {
    return {
      label: 'Juara 3',
      cls: 'bg-violet/10 text-violet border-violet/30',
    };
  }
  return {
    label: `Peringkat #${r}`,
    cls: 'bg-violet/10 text-plum border-violet/30',
  };
}

export default function NominasiJuaraPage() {
  const [events, setEvents] = useState([]);
  const [eventError, setEventError] = useState('');
  const [result, setResult] = useState(null);

  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedJenjang, setSelectedJenjang] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetchEventFilters(controller.signal)
      .then(setEvents)
      .catch(() => {
        if (!controller.signal.aborted) setEventError('Gagal memuat filter event dan mata pelajaran.');
      });

    return () => controller.abort();
  }, []);

  const availableSubjects = useMemo(() => {
    if (selectedEventId) {
      const ev = events.find((e) => String(e.id) === String(selectedEventId));
      return ev?.subjects || [];
    }
    const map = new Map();
    events.forEach((ev) => {
      (ev.subjects || []).forEach((s) => {
        if (!map.has(s.id)) map.set(s.id, s);
      });
    });
    return Array.from(map.values());
  }, [events, selectedEventId]);

  const params = new URLSearchParams();
  if (selectedEventId) params.set('event_id', selectedEventId);
  if (selectedSubjectId) params.set('subject_id', selectedSubjectId);
  const path = params.size ? `/juara?${params}` : '/juara';

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(path, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setResult({ path, winners: readList(res, 'juara') });
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setResult({ path, error: err.message || 'Gagal memuat daftar juara.' });
        }
      });
    return () => controller.abort();
  }, [path]);

  const loading = result?.path !== path;
  const winners = result?.winners;
  const filteredWinners = useMemo(() => {
    return (winners ?? []).filter((item) => {
      if (selectedJenjang && String(item.jenjang).toUpperCase() !== selectedJenjang) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNama = item.nama_lengkap?.toLowerCase().includes(q);
        const matchSekolah = item.asal_sekolah?.toLowerCase().includes(q);
        return matchNama || matchSekolah;
      }
      return true;
    });
  }, [winners, selectedJenjang, searchQuery]);

  return (
    <>
      {/* Hero */}
      <section className="bg-violet/10 py-12 px-5">
        <div className="max-w-300 mx-auto">
          <span className="font-serif-custom italic text-magenta text-[18px] leading-none block mb-2">
            Nominasi &amp; Prestasi
          </span>
          <h1 className="font-serif-custom text-[32px] sm:text-[44px] font-semibold text-plum tracking-[-0.01em] mb-3 leading-[1.08]">
            Daftar Para Juara
          </h1>
          <p className="text-muted text-[14px] leading-[1.75] max-w-140">
            Apresiasi resmi bagi para peserta berprestasi dalam kompetisi pendidikan Yayasan Intan
            Mutia.
          </p>
        </div>
      </section>

      <div className="max-w-300 mx-auto px-5 pt-8 pb-20">
        {/* Filter Bar */}
        <div className="border border-garis rounded-none p-5 bg-white mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[0.72rem] font-semibold text-muted uppercase mb-1.5">
              Kompetisi / Event
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setSelectedSubjectId('');
              }}
              className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs bg-white focus:outline-none focus:border-jingga"
            >
              <option value="">Semua Event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.judul}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[0.72rem] font-semibold text-muted uppercase mb-1.5">
              Mata Pelajaran
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs bg-white focus:outline-none focus:border-jingga"
            >
              <option value="">Semua Pelajaran</option>
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[0.72rem] font-semibold text-muted uppercase mb-1.5">
              Jenjang
            </label>
            <select
              value={selectedJenjang}
              onChange={(e) => setSelectedJenjang(e.target.value)}
              className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs bg-white focus:outline-none focus:border-jingga"
            >
              <option value="">Semua Jenjang</option>
              <option value="TK">TK</option>
              <option value="SD">SD</option>
              <option value="SMP">SMP</option>
              <option value="SMA">SMA</option>
            </select>
          </div>

          <div>
            <label className="block text-[0.72rem] font-semibold text-muted uppercase mb-1.5">
              Cari Peserta / Sekolah
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik nama peserta atau sekolah..."
              className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs focus:outline-none focus:border-jingga"
            />
          </div>
        </div>

        {eventError && (
          <div role="alert" className="min-h-12 mb-6 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
            {eventError}
          </div>
        )}

        {/* Tabel Daftar Juara */}
        {loading ? (
          <p className="text-sm text-muted">Memuat daftar para juara...</p>
        ) : result.error ? (
          <p role="alert" className="text-sm text-error">{result.error}</p>
        ) : filteredWinners.length === 0 ? (
          <div className="border border-garis rounded-none p-12 text-center text-sm text-muted bg-white">
            Belum ada data juara yang sesuai dengan filter.
          </div>
        ) : (
          <div className="border border-garis rounded-none overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gading border-b border-garis text-[0.72rem] font-semibold text-muted uppercase tracking-wider">
                    <th className="py-3.5 px-4">Peringkat</th>
                    <th className="py-3.5 px-4">Nama Peserta</th>
                    <th className="py-3.5 px-4">Asal Sekolah</th>
                    <th className="py-3.5 px-4">Jenjang</th>
                    <th className="py-3.5 px-4">Event &amp; Pelajaran</th>
                    <th className="py-3.5 px-4 text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis text-xs">
                  {filteredWinners.map((w, idx) => {
                    const badge = getMedalBadge(w.rank);
                    return (
                      <tr key={idx} className="hover:bg-gading">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block border px-2.5 py-1 rounded-full text-[0.7rem] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-plum">
                          {w.nama_lengkap}
                        </td>
                        <td className="py-3.5 px-4 text-muted">{w.asal_sekolah}</td>
                        <td className="py-3.5 px-4 font-semibold text-muted">{w.jenjang}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-plum">
                            {w.event?.judul || '-'}
                          </div>
                          <div className="text-[0.72rem] text-magenta font-semibold">
                            {w.mata_pelajaran || '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-plum">
                          {w.nilai}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
