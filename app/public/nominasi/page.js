'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';

function getMedalBadge(rank) {
  const r = Number(rank);
  if (r === 1) {
    return {
      label: 'Juara 1',
      cls: 'bg-amber-100 text-amber-800 border-amber-300',
    };
  }
  if (r === 2) {
    return {
      label: 'Juara 2',
      cls: 'bg-slate-100 text-slate-700 border-slate-300',
    };
  }
  if (r === 3) {
    return {
      label: 'Juara 3',
      cls: 'bg-orange-100 text-orange-800 border-orange-300',
    };
  }
  return {
    label: `Peringkat #${r}`,
    cls: 'bg-[#f3e8ff] text-[#3b0764] border-[#e9d5ff]',
  };
}

export default function NominasiJuaraPage() {
  const [events, setEvents] = useState([]);
  const [winners, setWinners] = useState([]);

  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedJenjang, setSelectedJenjang] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch('/events')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.data || [];
        setEvents(list);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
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

  const loadWinners = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (selectedEventId) params.set('event_id', selectedEventId);
      if (selectedSubjectId) params.set('subject_id', selectedSubjectId);

      const query = params.toString();
      const res = await apiFetch(query ? `/juara?${query}` : '/juara');
      const list = Array.isArray(res) ? res : res?.data || [];
      setWinners(list);
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar juara.');
    } finally {
      setLoading(false);
    }
  }, [selectedEventId, selectedSubjectId]);

  useEffect(() => {
    loadWinners();
  }, [loadWinners]);

  const filteredWinners = useMemo(() => {
    return winners.filter((item) => {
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
      <section className="bg-[#f3e8ff] py-12 px-5">
        <div className="max-w-285 mx-auto">
          <span className="text-[#db2777] text-[0.85rem] font-bold tracking-[1px] uppercase block mb-2">
            NOMINASI &amp; PRESTASI
          </span>
          <h1 className="text-[2rem] sm:text-[2.4rem] font-extrabold text-[#2b0c3d] tracking-[-0.5px] mb-2">
            Daftar Para Juara
          </h1>
          <p className="text-[#6b7280] text-[0.9rem] max-w-140">
            Apresiasi resmi bagi para peserta berprestasi dalam kompetisi pendidikan Yayasan Intan
            Mutia.
          </p>
        </div>
      </section>

      <div className="max-w-285 mx-auto px-5 pt-8 pb-20">
        {/* Filter Bar */}
        <div className="border border-[#e5e7eb] rounded-lg p-5 bg-white mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[0.72rem] font-bold text-[#374151] uppercase mb-1.5">
              Kompetisi / Event
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setSelectedSubjectId('');
              }}
              className="w-full px-3 py-2.5 border border-[#d1d5db] rounded-md text-xs bg-white focus:outline-none focus:border-[#24143a]"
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
            <label className="block text-[0.72rem] font-bold text-[#374151] uppercase mb-1.5">
              Mata Pelajaran
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full px-3 py-2.5 border border-[#d1d5db] rounded-md text-xs bg-white focus:outline-none focus:border-[#24143a]"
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
            <label className="block text-[0.72rem] font-bold text-[#374151] uppercase mb-1.5">
              Jenjang
            </label>
            <select
              value={selectedJenjang}
              onChange={(e) => setSelectedJenjang(e.target.value)}
              className="w-full px-3 py-2.5 border border-[#d1d5db] rounded-md text-xs bg-white focus:outline-none focus:border-[#24143a]"
            >
              <option value="">Semua Jenjang</option>
              <option value="TK">TK</option>
              <option value="SD">SD</option>
              <option value="SMP">SMP</option>
              <option value="SMA">SMA</option>
            </select>
          </div>

          <div>
            <label className="block text-[0.72rem] font-bold text-[#374151] uppercase mb-1.5">
              Cari Peserta / Sekolah
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik nama peserta atau sekolah..."
              className="w-full px-3 py-2.5 border border-[#d1d5db] rounded-md text-xs focus:outline-none focus:border-[#24143a]"
            />
          </div>
        </div>

        {error && (
          <div className="mb-6 px-4 py-3 rounded-md bg-red-50 border border-red-300 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Tabel Daftar Juara */}
        {loading ? (
          <p className="text-sm text-[#6b7280]">Memuat daftar para juara...</p>
        ) : filteredWinners.length === 0 ? (
          <div className="border border-[#e5e7eb] rounded-lg p-12 text-center text-sm text-[#6b7280] bg-white">
            Belum ada data juara yang sesuai dengan filter.
          </div>
        ) : (
          <div className="border border-[#e5e7eb] rounded-lg overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f9fafb] border-b border-[#e5e7eb] text-[0.72rem] font-extrabold text-[#374151] uppercase tracking-wider">
                    <th className="py-3.5 px-4">Peringkat</th>
                    <th className="py-3.5 px-4">Nama Peserta</th>
                    <th className="py-3.5 px-4">Asal Sekolah</th>
                    <th className="py-3.5 px-4">Jenjang</th>
                    <th className="py-3.5 px-4">Event &amp; Pelajaran</th>
                    <th className="py-3.5 px-4 text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3f4f6] text-xs">
                  {filteredWinners.map((w, idx) => {
                    const badge = getMedalBadge(w.rank);
                    return (
                      <tr key={idx} className="hover:bg-[#fafafa]">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block border px-2.5 py-1 rounded-sm text-[0.7rem] font-extrabold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#111827]">
                          {w.nama_lengkap}
                        </td>
                        <td className="py-3.5 px-4 text-[#4b5563]">{w.asal_sekolah}</td>
                        <td className="py-3.5 px-4 font-semibold text-[#374151]">{w.jenjang}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#2b0c3d]">
                            {w.event?.judul || '-'}
                          </div>
                          <div className="text-[0.72rem] text-[#db2777] font-bold">
                            {w.mata_pelajaran || '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-extrabold text-[#111827]">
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