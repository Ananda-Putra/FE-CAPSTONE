'use client';

import { useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function SubjectTab({ eventId, subjects, loading, onReload }) {
  const [namaBaru, setNamaBaru] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editingNama, setEditingNama] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleCreate(e) {
    e.preventDefault();
    if (!namaBaru.trim()) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await apiFetch(`/admin/events/${eventId}/subjects`, {
        method: 'POST',
        body: JSON.stringify({ nama: namaBaru.trim() }),
      });
      setNamaBaru('');
      setSuccess('Mata pelajaran berhasil ditambahkan.');
      onReload();
    } catch (err) {
      setError(err.message || 'Gagal menambahkan mata pelajaran.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(sub) {
    setEditingId(sub.id);
    setEditingNama(sub.nama);
    setError('');
    setSuccess('');
  }

  async function handleUpdate(subjectId) {
    if (!editingNama.trim()) return;

    setUpdatingId(subjectId);
    setError('');
    setSuccess('');
    try {
      await apiFetch(`/admin/subjects/${subjectId}`, {
        method: 'PUT',
        body: JSON.stringify({ nama: editingNama.trim() }),
      });
      setEditingId(null);
      setSuccess('Mata pelajaran berhasil diperbarui.');
      onReload();
    } catch (err) {
      setError(err.message || 'Gagal memperbarui mata pelajaran.');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(sub) {
    if (!window.confirm(`Hapus mata pelajaran "${sub.nama}"?`)) return;

    setDeletingId(sub.id);
    setError('');
    setSuccess('');
    try {
      await apiFetch(`/admin/subjects/${sub.id}`, { method: 'DELETE' });
      setSuccess('Mata pelajaran dihapus.');
      onReload();
    } catch (err) {
      setError(err.message || 'Gagal menghapus mata pelajaran.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      {error && (
        <div className="p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}
      {success && (
        <div className="p-3 rounded-[3px] bg-[#e6f6ee] border border-teal/30 text-teal text-xs font-body">
          {success}
        </div>
      )}

      {/* Form Tambah Mapel */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-border rounded-[3px] p-4 flex flex-wrap items-center gap-3"
      >
        <input
          type="text"
          value={namaBaru}
          onChange={(e) => setNamaBaru(e.target.value)}
          placeholder="Nama mata pelajaran (contoh: Matematika, IPA, Bahasa Inggris)"
          required
          className="flex-1 min-w-60 border border-border rounded-[3px] px-3 py-2 text-sm font-body bg-white focus:outline-none focus:border-purpleDark"
        />
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 rounded-[3px] bg-purpleDark text-white text-sm font-body font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {submitting ? 'Menyimpan...' : '+ Tambah Mapel'}
        </button>
      </form>

      {/* Tabel Mapel */}
      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat mata pelajaran...</p>
        ) : subjects.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">Belum ada mata pelajaran untuk event ini.</p>
        ) : (
          <table className="w-full min-w-[520px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Nama Mata Pelajaran</th>
                <th className="py-3 px-4 font-semibold">Peserta Lunas</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {subjects.map((sub) => {
                const isEditing = editingId === sub.id;
                return (
                  <tr key={sub.id} className="hover:bg-[#fcfcfc]">
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingNama}
                          onChange={(e) => setEditingNama(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleUpdate(sub.id);
                            }
                          }}
                          className="w-full border border-purpleDark rounded-[3px] px-2.5 py-1 text-sm font-body focus:outline-none"
                        />
                      ) : (
                        <span className="font-semibold text-[#1f1f1f]">{sub.nama}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-textGray">{sub.peserta_lunas ?? 0} peserta</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={updatingId === sub.id}
                            onClick={() => handleUpdate(sub.id)}
                            className="px-3 py-1 rounded-[3px] bg-purpleDark text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                          >
                            {updatingId === sub.id ? '...' : 'Simpan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1 rounded-[3px] border border-border text-xs font-semibold text-textGray hover:bg-[#fafafa] cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(sub)}
                            className="px-3 py-1 rounded-[3px] border border-border text-xs font-semibold text-purpleDark hover:bg-sidebarActive cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === sub.id}
                            onClick={() => handleDelete(sub)}
                            className="px-3 py-1 rounded-[3px] border border-red/30 text-xs font-semibold text-red hover:bg-red/10 disabled:opacity-50 cursor-pointer"
                          >
                            {deletingId === sub.id ? '...' : 'Hapus'}
                          </button>
                        </div>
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