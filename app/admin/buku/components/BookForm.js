'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, getStorageUrl } from '@/lib/api';

export default function BookForm({ initialData = null }) {
  const router = useRouter();
  const isEdit = Boolean(initialData?.id);

  const [form, setForm] = useState({
    judul: initialData?.judul || '',
    penulis: initialData?.penulis || '',
    deskripsi: initialData?.deskripsi || '',
    harga: initialData?.harga ?? '',
    stok: initialData?.stok ?? '',
    is_active: initialData ? Boolean(initialData.is_active) : true,
  });

  const [coverFile, setCoverFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(getStorageUrl(initialData?.cover) || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});

    try {
      const fd = new FormData();
      fd.append('judul', form.judul);
      fd.append('penulis', form.penulis);
      fd.append('deskripsi', form.deskripsi);
      fd.append('harga', String(form.harga));
      fd.append('stok', String(form.stok));
      fd.append('is_active', form.is_active ? '1' : '0');

      if (coverFile) {
        fd.append('cover', coverFile);
      }

      if (isEdit) {
        fd.append('_method', 'PUT');
        await apiFetch(`/admin/books/${initialData.id}`, {
          method: 'POST',
          body: fd,
        });
      } else {
        await apiFetch('/admin/books', {
          method: 'POST',
          body: fd,
        });
      }

      router.push('/admin/buku');
      router.refresh();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data buku.');
      if (err.errors) {
        setFieldErrors(err.errors);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'w-full border border-border rounded-[3px] px-3 py-2 text-sm font-baloo bg-white focus:outline-none focus:border-purpleDark';
  const labelClass = 'block text-xs font-semibold text-textGray mb-1 font-baloo';

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-border rounded-[3px] p-6 max-w-3xl space-y-5"
    >
      {error && (
        <div className="p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-baloo">{error}</div>
      )}

      {/* Judul & Penulis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Judul Buku *</label>
          <input
            type="text"
            name="judul"
            value={form.judul}
            onChange={handleChange}
            required
            placeholder="Contoh: Modul Persiapan OSN Matematika SD"
            className={inputClass}
          />
          {fieldErrors.judul && <p className="text-xs text-red mt-1">{fieldErrors.judul[0]}</p>}
        </div>

        <div>
          <label className={labelClass}>Penulis *</label>
          <input
            type="text"
            name="penulis"
            value={form.penulis}
            onChange={handleChange}
            required
            placeholder="Nama penulis atau tim penyusun"
            className={inputClass}
          />
          {fieldErrors.penulis && <p className="text-xs text-red mt-1">{fieldErrors.penulis[0]}</p>}
        </div>
      </div>

      {/* Slug read-only saat edit */}
      {isEdit && initialData?.slug && (
        <div>
          <label className={labelClass}>Slug (Otomatis dari Judul)</label>
          <input
            type="text"
            value={`/${initialData.slug}`}
            disabled
            className="w-full border border-border rounded-[3px] px-3 py-2 text-xs font-baloo bg-[#fafafa] text-textGray"
          />
        </div>
      )}

      {/* Deskripsi */}
      <div>
        <label className={labelClass}>Deskripsi *</label>
        <textarea
          name="deskripsi"
          rows={4}
          value={form.deskripsi}
          onChange={handleChange}
          required
          placeholder="Sinopsis, jumlah halaman, atau materi yang dibahas..."
          className={inputClass}
        />
        {fieldErrors.deskripsi && <p className="text-xs text-red mt-1">{fieldErrors.deskripsi[0]}</p>}
      </div>

      {/* Harga & Stok */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Harga (Rp) *</label>
          <input
            type="number"
            name="harga"
            min="0"
            step="1"
            value={form.harga}
            onChange={handleChange}
            required
            placeholder="75000"
            className={inputClass}
          />
          {fieldErrors.harga && <p className="text-xs text-red mt-1">{fieldErrors.harga[0]}</p>}
        </div>

        <div>
          <label className={labelClass}>Stok *</label>
          <input
            type="number"
            name="stok"
            min="0"
            step="1"
            value={form.stok}
            onChange={handleChange}
            required
            placeholder="50"
            className={inputClass}
          />
          {fieldErrors.stok && <p className="text-xs text-red mt-1">{fieldErrors.stok[0]}</p>}
        </div>
      </div>

      {/* Status Tampil */}
      <div className="pt-1">
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            name="is_active"
            checked={form.is_active}
            onChange={handleChange}
            className="w-4 h-4 accent-purpleDark rounded-xs cursor-pointer"
          />
          <span className="text-sm font-baloo font-semibold text-[#1f1f1f]">
            Tampilkan buku di katalog publik (Aktif)
          </span>
        </label>
        {fieldErrors.is_active && <p className="text-xs text-red mt-1">{fieldErrors.is_active[0]}</p>}
      </div>

      {/* Cover Buku */}
      <div>
        <label className={labelClass}>Cover Buku (JPG/PNG/WebP, maks. 2MB)</label>
        <div className="flex flex-wrap items-start gap-4">
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Preview cover buku"
              className="w-24 h-32 rounded-[3px] object-cover border border-border"
            />
          )}
          <div className="flex-1 min-w-52">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="block w-full text-xs text-textGray font-baloo file:mr-3 file:py-2 file:px-3 file:rounded-[3px] file:border-0 file:text-xs file:font-semibold file:bg-sidebarActive file:text-purpleDark cursor-pointer"
            />
            {fieldErrors.cover && <p className="text-xs text-red mt-1">{fieldErrors.cover[0]}</p>}
          </div>
        </div>
      </div>

      {/* Tombol Aksi */}
      <div className="flex items-center gap-3 pt-2 border-t border-[#eee]">
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2 rounded-[3px] bg-purpleDark text-white text-sm font-baloo font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Buku'}
        </button>

        <Link
          href="/admin/buku"
          className="px-4 py-2 rounded-[3px] border border-border text-sm font-baloo text-textGray hover:bg-[#fafafa]"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}