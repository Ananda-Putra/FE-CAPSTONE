'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import SubjectTab from './components/SubjectTab';
import NilaiTab from './components/NilaiTab';
import SertifikatTab from './components/SertifikatTab';

const TABS = [
  { id: 'mapel', label: '1. Mata Pelajaran' },
  { id: 'nilai', label: '2. Nilai & Ranking' },
  { id: 'sertifikat', label: '3. Template & Sertifikat' },
];

function NominasiContent() {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loadingEvents, setLoadingEvents] = useState(true);

  const [subjects, setSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);

  const [activeTab, setActiveTab] = useState('nilai');
  const [error, setError] = useState('');

  // Ambil daftar event
  useEffect(() => {
    let active = true;
    setLoadingEvents(true);

    apiFetch('/admin/events?page=1')
      .then((data) => {
        if (!active) return;
        const list = data?.events || [];
        setEvents(list);
        if (list.length > 0) {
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
  }, []);

  // Ambil mata pelajaran pada event terpilih
  const loadSubjects = useCallback(async () => {
    if (!selectedEventId) {
      setSubjects([]);
      return;
    }

    setLoadingSubjects(true);
    try {
      const data = await apiFetch(`/admin/events/${selectedEventId}/subjects`);
      setSubjects(data?.subjects || []);
    } catch (err) {
      if (err.status === 404) {
        setSubjects([]);
      } else {
        setError(err.message || 'Gagal memuat mata pelajaran.');
      }
    } finally {
      setLoadingSubjects(false);
    }
  }, [selectedEventId]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold text-pink mb-1">Manajemen</p>
          <h1 className="font-serif-custom text-2xl font-semibold">Nominasi & Sertifikat</h1>
        </div>

        {/* Pemilih Event */}
        <div className="w-full sm:w-80">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-textGray mb-1 font-body">
            Pilih Event
          </label>
          <select
            value={selectedEventId}
            disabled={loadingEvents || events.length === 0}
            onChange={(e) => setSelectedEventId(e.target.value)}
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

      {error && (
        <div className="mb-4 p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}

      {/* Navigasi Tab */}
      <div className="flex flex-wrap gap-2 mb-5 border-b border-border pb-3">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-[3px] text-xs font-body font-semibold border cursor-pointer ${
                active
                  ? 'bg-purpleDark text-white border-purpleDark'
                  : 'bg-white text-textGray border-border hover:bg-[#fafafa]'
              }`}
            >
              {tab.label}
              {tab.id === 'mapel' && subjects.length > 0 && (
                <span
                  className={`ml-2 px-1.5 py-0.2 rounded-xs text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-sidebarActive text-purpleDark'
                  }`}
                >
                  {subjects.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {!selectedEventId ? (
        <div className="bg-white border border-border rounded-[3px] p-6 text-sm text-textGray font-body">
          Silakan pilih event terlebih dahulu.
        </div>
      ) : (
        <>
          {activeTab === 'mapel' && (
            <SubjectTab
              eventId={selectedEventId}
              subjects={subjects}
              loading={loadingSubjects}
              onReload={loadSubjects}
            />
          )}

          {activeTab === 'nilai' && (
            <NilaiTab eventId={selectedEventId} subjects={subjects} loadingSubjects={loadingSubjects} />
          )}

          {activeTab === 'sertifikat' && (
            <SertifikatTab eventId={selectedEventId} subjects={subjects} loadingSubjects={loadingSubjects} />
          )}
        </>
      )}
    </div>
  );
}

export default function NominasiPage() {
  return (
    <Suspense fallback={<p className="text-sm text-textGray font-body">Memuat halaman nominasi...</p>}>
      <NominasiContent />
    </Suspense>
  );
}