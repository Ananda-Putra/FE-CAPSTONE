'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function NilaiTab({ eventId, subjects, loadingSubjects }) {
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [rows, setRows] = useState([]);
  const [scoreInputs, setScoreInputs] = useState({});

  const [loading, setLoading] = useState(false);
  const [savingRegId, setSavingRegId] = useState(null);
  const [rankingLoading, setRankingLoading] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Auto pilih mapel pertama saat subjects tersedia
  useEffect(() => {
    if (subjects.length === 0) {
      setSelectedSubjectId('');
      return;
    }
    const exists = subjects.some((s) => String(s.id) === String(selectedSubjectId));
    if (!exists) {
      setSelectedSubjectId(String(subjects[0].id));
    }
  }, [subjects, selectedSubjectId]);

  const loadNilai = useCallback(async () => {
    if (!eventId || !selectedSubjectId) {
      setRows([]);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(`/admin/events/${eventId}/nilai?subject_id=${selectedSubjectId}`);
      const list = data?.nilai || [];
      setRows(list);

      const initialScores = {};
      list.forEach((item) => {
        initialScores[item.registration_id] = item.nilai ?? '';
      });
      setScoreInputs(initialScores);
    } catch (err) {
      if (err.status === 404) {
        setRows([]);
        setScoreInputs({});
      } else {
        setError(err.message || 'Gagal memuat daftar nilai peserta.');
      }
    } finally {
      setLoading(false);
    }
  }, [eventId, selectedSubjectId]);

  useEffect(() => {
    loadNilai();
  }, [loadNilai]);

  async function handleSaveScore(registrationId) {
    const rawVal = scoreInputs[registrationId];
    if (rawVal === '' || rawVal === null || rawVal === undefined) {
      setError('Nilai tidak boleh kosong.');
      return;
    }

    const numericVal = Number(rawVal);
    if (Number.isNaN(numericVal) || numericVal < 0) {
      setError('Masukkan angka nilai yang valid.');
      return;
    }

    setSavingRegId(registrationId);
    setError('');
    setSuccess('');
    try {
      await apiFetch(`/admin/events/${eventId}/nilai`, {
        method: 'POST',
        body: JSON.stringify({
          registration_id: registrationId,
          nilai: numericVal,
        }),
      });
      setSuccess('Nilai tersimpan. Klik "Hitung Ranking" setelah semua peserta dinilai.');
      await loadNilai();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan nilai.');
    } finally {
      setSavingRegId(null);
    }
  }

  async function handleHitungRanking() {
    if (!selectedSubjectId) return;

    setRankingLoading(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiFetch(`/admin/events/${eventId}/ranking`, {
        method: 'POST',
        body: JSON.stringify({ subject_id: Number(selectedSubjectId) }),
      });
      const list = data?.nilai || [];
      setRows(list);
      setSuccess('Ranking mata pelajaran berhasil dihitung.');
    } catch (err) {
      const belum = err.errors?.belum_dinilai;
      setError(
        belum ? `${err.message} (Masih ada ${belum} peserta lunas belum dinilai)` : err.message || 'Gagal menghitung ranking.'
      );
    } finally {
      setRankingLoading(false);
    }
  }

  const totalLunas = rows.length;
  const sudahDinilai = rows.filter((r) => r.nilai !== null && r.nilai !== undefined).length;
  const semuaDinilai = totalLunas > 0 && sudahDinilai === totalLunas;

  return (
    <div className="space-y-4">
      {/* Bar Kontrol Mapel & Hitung Ranking */}
      <div className="bg-white border border-border rounded-[3px] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-textGray mb-1 font-body">
              Mata Pelajaran
            </label>
            <select
              value={selectedSubjectId}
              disabled={loadingSubjects || subjects.length === 0}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setSuccess('');
                setError('');
              }}
              className="w-64 border border-border rounded-[3px] px-3 py-2 text-sm font-body bg-white focus:outline-none focus:border-purpleDark"
            >
              {subjects.length === 0 && <option value="">Belum ada mata pelajaran</option>}
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.nama}
                </option>
              ))}
            </select>
          </div>

          {totalLunas > 0 && (
            <div className="pt-4 text-xs font-body text-textGray">
              Progress Penilaian:{' '}
              <span className={`font-semibold ${semuaDinilai ? 'text-teal' : 'text-orange'}`}>
                {sudahDinilai} / {totalLunas} peserta lunas
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={rankingLoading || !semuaDinilai}
          onClick={handleHitungRanking}
          title={!semuaDinilai ? 'Semua peserta lunas harus memiliki nilai terlebih dahulu' : 'Hitung ulang ranking'}
          className="px-4 py-2 rounded-[3px] bg-purpleDark text-white text-sm font-body font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer"
        >
          {rankingLoading ? 'Menghitung...' : 'Hitung Ranking'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}
      {success && (
        <div className="p-3 rounded-[3px] bg-[#e6f6ee] border border-teal/30 text-teal text-xs font-body">
          {success}
        </div>
      )}

      {/* Tabel Input Nilai */}
      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat daftar peserta lunas...</p>
        ) : !selectedSubjectId ? (
          <p className="p-6 text-sm text-textGray font-body">
            Tambahkan mata pelajaran terlebih dahulu pada tab 1.
          </p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">
            Belum ada peserta berstatus <strong>Lunas</strong> pada mata pelajaran ini.
          </p>
        ) : (
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Kode</th>
                <th className="py-3 px-4 font-semibold">Peserta</th>
                <th className="py-3 px-4 font-semibold">Jenjang</th>
                <th className="py-3 px-4 font-semibold">Input Nilai</th>
                <th className="py-3 px-4 font-semibold">Ranking</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {rows.map((item) => {
                const isSaving = savingRegId === item.registration_id;
                const currentInput = scoreInputs[item.registration_id] ?? '';
                const isDirty = String(currentInput) !== String(item.nilai ?? '');

                return (
                  <tr key={item.registration_id} className="hover:bg-[#fcfcfc]">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-[3px] bg-sidebarActive text-purpleDark text-xs font-semibold">
                        {item.kode}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#1f1f1f]">{item.nama_lengkap}</p>
                      <p className="text-xs text-textGray">{item.asal_sekolah}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-textGray whitespace-nowrap">{item.jenjang}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="1000"
                          value={currentInput}
                          onChange={(e) =>
                            setScoreInputs((prev) => ({
                              ...prev,
                              [item.registration_id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveScore(item.registration_id);
                            }
                          }}
                          placeholder="0 - 100"
                          className="w-28 border border-border rounded-[3px] px-2.5 py-1.5 text-sm font-body bg-white focus:outline-none focus:border-purpleDark"
                        />
                        <button
                          type="button"
                          disabled={isSaving || currentInput === ''}
                          onClick={() => handleSaveScore(item.registration_id)}
                          className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                            isDirty
                              ? 'bg-purpleDark text-white hover:opacity-90'
                              : 'border border-border text-purpleDark bg-white hover:bg-sidebarActive'
                          }`}
                        >
                          {isSaving ? '...' : 'Simpan'}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.rank != null ? (
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-[3px] text-xs font-semibold ${
                            item.rank <= 3
                              ? 'bg-[#fff4e5] text-orange'
                              : item.rank <= 30
                                ? 'bg-[#e6f6ee] text-teal'
                                : 'bg-[#f3f4f6] text-textGray'
                          }`}
                        >
                          Rank #{item.rank}
                        </span>
                      ) : (
                        <span className="text-xs text-textGray">Belum dihitung</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}