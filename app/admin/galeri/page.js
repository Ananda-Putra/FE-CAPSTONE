'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function extractList(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.galleries)) return res.galleries;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

export default function AdminGaleriPage() {
  const [galleries, setGalleries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // State Modal & Form Upload
  const [showModal, setShowModal] = useState(false);
  const [judul, setJudul] = useState('');
  const [urutan, setUrutan] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [fileGambar, setFileGambar] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const loadGalleries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/admin/galleries?_t=${Date.now()}`, {
        cache: 'no-store',
      });
      setGalleries(extractList(res));
    } catch (err) {
      setError(err.message || 'Gagal memuat data galeri.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGalleries();
  }, [loadGalleries]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileGambar(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  }

  function resetForm() {
    setJudul('');
    setUrutan(0);
    setIsActive(true);
    setFileGambar(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
  }

  function openModal() {
    resetForm();
    setError('');
    setSuccess('');
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!fileGambar) {
      setError('Pilih file gambar terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      if (judul.trim()) formData.append('judul', judul.trim());
      formData.append('gambar', fileGambar);
      formData.append('urutan', String(Number(urutan) || 0));
      formData.append('is_active', isActive ? '1' : '0');

      const createdRes = await apiFetch('/admin/galleries', {
        method: 'POST',
        body: formData,
      });

      const createdItem = createdRes?.data || createdRes?.gallery || createdRes;
      if (createdItem?.id) {
        setGalleries((prev) => [createdItem, ...prev]);
      }

      setShowModal(false);
      resetForm();
      setSuccess('Foto galeri berhasil ditambahkan.');
      await loadGalleries();
    } catch (err) {
      setError(err.message || 'Gagal mengunggah foto galeri.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Hapus foto "${item.judul || 'Tanpa Judul'}" dari galeri?`)) return;

    setDeletingId(item.id);
    setError('');
    setSuccess('');

    try {
      await apiFetch(`/admin/galleries/${item.id}`, {
        method: 'DELETE',
      });
      setGalleries((prev) => prev.filter((g) => g.id !== item.id));
      setSuccess('Foto galeri berhasil dihapus.');
      await loadGalleries();
    } catch (err) {
      setError(err.message || 'Gagal menghapus foto galeri.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="max-w-300 mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold text-pink mb-1">Konten Publik</p>
          <h1 className="font-serif-custom text-2xl font-semibold">Kelola Galeri</h1>
          <p className="text-xs text-[#6b7280] mt-0.5">
            Foto yang diunggah akan tampil di halaman Tentang Kami
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center justify-center w-full sm:w-auto bg-[#24143a] hover:bg-[#331b57] text-white px-5 py-2.5 rounded-md text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          + Tambah Foto
        </button>
      </div>

      {/* Notifikasi */}
      {error && (
        <div className="mb-5 px-4 py-3 rounded-md bg-red-50 border border-red-300 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-5 px-4 py-3 rounded-md bg-[#f0fdf4] border border-[#10b981] text-[#065f46] text-xs font-semibold">
          {success}
        </div>
      )}

      {/* Grid Daftar Foto */}
      {loading ? (
        <p className="text-sm text-[#6b7280]">Memuat foto galeri...</p>
      ) : galleries.length === 0 ? (
        <div className="border border-[#e5e7eb] rounded-lg p-12 text-center bg-white">
          <p className="text-sm text-[#6b7280] mb-4">
            Belum ada foto galeri yang diunggah.
          </p>
          <button
            type="button"
            onClick={openModal}
            className="bg-[#24143a] text-white px-5 py-2.5 rounded-md text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Unggah Foto Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {galleries.map((item) => (
            <div
              key={item.id}
              className="border border-[#e5e7eb] rounded-lg overflow-hidden bg-white flex flex-col shadow-xs"
            >
              <div className="h-52.5 bg-[#f3f4f6] relative overflow-hidden">
                <img
                  src={item.gambar_url}
                  alt={item.judul || 'Foto Galeri'}
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-3 right-3 px-2.5 py-1 rounded-sm text-[0.68rem] font-bold uppercase ${
                    item.is_active
                      ? 'bg-[#d1fae5] text-[#065f46]'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {item.is_active ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>

              <div className="p-4 flex flex-col grow">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#111827] line-clamp-1">
                      {item.judul || 'Tanpa Keterangan'}
                    </h3>
                    <span className="text-[0.72rem] text-[#6b7280]">
                      Urutan tampil: {item.urutan ?? 0}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item)}
                  className="mt-auto w-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 py-2 rounded-[5px] text-xs font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                >
                  {deletingId === item.id ? 'Menghapus...' : 'Hapus Foto'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Upload Foto */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
          onClick={() => !submitting && setShowModal(false)}
        >
          <div
            className="bg-white rounded-lg p-5 sm:p-7 w-full max-w-125 max-h-[90vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-serif-custom text-xl font-semibold text-[#2b0c3d] mb-5">
              Tambah Foto Galeri
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1">
                  File Foto (JPG, PNG, WEBP · Maks. 2MB) *
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  onChange={handleFileChange}
                  className="w-full text-xs text-[#374151] border border-[#d1d5db] rounded-md p-2 file:mr-3 file:py-1.5 file:px-3 file:rounded-sm file:border-0 file:text-xs file:font-bold file:bg-[#f3e8ff] file:text-[#3b0764] cursor-pointer"
                />
                {previewUrl && (
                  <div className="mt-3 h-45 rounded-md overflow-hidden border border-[#e5e7eb] bg-[#f9fafb]">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1">
                  Judul / Keterangan Foto (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Final Olimpiade Matematika Nasional 2026"
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  className="w-full px-3 py-2.5 border border-[#d1d5db] rounded-md text-xs focus:outline-none focus:border-[#24143a]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">
                    Urutan Tampil
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={urutan}
                    onChange={(e) => setUrutan(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#d1d5db] rounded-md text-xs focus:outline-none focus:border-[#24143a]"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#374151] sm:pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  Tampilkan di Publik
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#f3f4f6]">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-[#d1d5db] rounded-md text-xs font-bold uppercase text-[#374151] hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#24143a] hover:bg-[#331b57] disabled:opacity-50 text-white rounded-md text-xs font-bold uppercase cursor-pointer"
                >
                  {submitting ? 'Mengunggah...' : 'Simpan Foto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}