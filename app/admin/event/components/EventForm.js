'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, getStorageUrl } from '@/lib/api';

function toDatetimeLocal(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toLaravelDatetime(value) {
  if (!value) return '';
  return value.replace('T', ' ') + (value.length === 16 ? ':00' : '');
}

export default function EventForm({ initialData = null }) {
  const router = useRouter();
  const isEdit = Boolean(initialData?.id);

  const [form, setForm] = useState({
    judul: initialData?.judul || '',
    deskripsi: initialData?.deskripsi || '',
    harga: initialData?.harga ?? '',
    pendaftaran_mulai: toDatetimeLocal(initialData?.pendaftaran_mulai),
    pendaftaran_selesai: toDatetimeLocal(initialData?.pendaftaran_selesai),
    tanggal_event: toDatetimeLocal(initialData?.tanggal_event),
    lokasi: initialData?.lokasi || '',
    status: initialData?.status || 'draft',
  });

  const [posterFile, setPosterFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(getStorageUrl(initialData?.poster));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPosterFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setFieldErrors({});

    try {
      const fd = new FormData();
      fd.append('judul', form.judul);
      fd.append('deskripsi', form.deskripsi);
      fd.append('harga', String(form.harga || 0));
      fd.append('pendaftaran_mulai', toLaravelDatetime(form.pendaftaran_mulai));
      fd.append('pendaftaran_selesai', toLaravelDatetime(form.pendaftaran_selesai));
      fd.append('tanggal_event', toLaravelDatetime(form.tanggal_event));
      fd.append('lokasi', form.lokasi);
      fd.append('status', form.status);

      if (posterFile) {
        fd.append('poster', posterFile);
      }

      if (isEdit) {
        fd.append('_method', 'PUT');
        await apiFetch(`/admin/events/${initialData.id}`, {
          method: 'POST',
          body: fd,
        });
      } else {
        await apiFetch('/admin/events', {
          method: 'POST',
          body: fd,
        });
      }

      router.push('/admin/event');
      router.refresh();
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat menyimpan event.');
      if (err.errors) setFieldErrors(err.errors);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full border border-border rounded-[3px] px-3 py-2 text-sm font-body bg-white focus:outline-none focus:border-purpleDark';
  const labelClass = 'block text-xs font-semibold text-textGray mb-1.5 font-body';

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-border rounded-[3px] p-4 sm:p-6 max-w-3xl space-y-5">
      {error && (
        <div className="p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}

      <div>
        <label className={labelClass}>Judul Event *</label>
        <input
          type="text"
          name="judul"
          value={form.judul}
          onChange={handleChange}
          required
          placeholder="Contoh: Olimpiade Matematika Nasional 2026"
          className={inputClass}
        />
        {fieldErrors.judul && <p className="text-xs text-red mt-1">{fieldErrors.judul[0]}</p>}
      </div>

      {isEdit && initialData?.slug && (
        <div>
          <label className={labelClass}>Slug (Otomatis dari Judul)</label>
          <input
            type="text"
            value={initialData.slug}
            readOnly
            disabled
            className={`${inputClass} bg-[#f9fafb] text-textGray cursor-not-allowed`}
          />
        </div>
      )}

      <div>
        <label className={labelClass}>Deskripsi *</label>
        <textarea
          name="deskripsi"
          value={form.deskripsi}
          onChange={handleChange}
          required
          rows={4}
          placeholder="Detail pelaksanaan, syarat peserta, hadiah, dll."
          className={inputClass}
        />
        {fieldErrors.deskripsi && <p className="text-xs text-red mt-1">{fieldErrors.deskripsi[0]}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Lokasi *</label>
          <input
            type="text"
            name="lokasi"
            value={form.lokasi}
            onChange={handleChange}
            required
            placeholder="Contoh: Online / Gedung Serbaguna Malang"
            className={inputClass}
          />
          {fieldErrors.lokasi && <p className="text-xs text-red mt-1">{fieldErrors.lokasi[0]}</p>}
        </div>

        <div>
          <label className={labelClass}>Biaya Pendaftaran (Rp) *</label>
          <input
            type="number"
            name="harga"
            min="0"
            value={form.harga}
            onChange={handleChange}
            required
            placeholder="0"
            className={inputClass}
          />
          {fieldErrors.harga && <p className="text-xs text-red mt-1">{fieldErrors.harga[0]}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>Pendaftaran Mulai *</label>
          <input
            type="datetime-local"
            name="pendaftaran_mulai"
            value={form.pendaftaran_mulai}
            onChange={handleChange}
            required
            className={inputClass}
          />
          {fieldErrors.pendaftaran_mulai && (
            <p className="text-xs text-red mt-1">{fieldErrors.pendaftaran_mulai[0]}</p>
          )}
        </div>

        <div>
          <label className={labelClass}>Pendaftaran Selesai *</label>
          <input
            type="datetime-local"
            name="pendaftaran_selesai"
            value={form.pendaftaran_selesai}
            onChange={handleChange}
            required
            className={inputClass}
          />
          {fieldErrors.pendaftaran_selesai && (
            <p className="text-xs text-red mt-1">{fieldErrors.pendaftaran_selesai[0]}</p>
          )}
        </div>

        <div>
          <label className={labelClass}>Tanggal Pelaksanaan *</label>
          <input
            type="datetime-local"
            name="tanggal_event"
            value={form.tanggal_event}
            onChange={handleChange}
            required
            className={inputClass}
          />
          {fieldErrors.tanggal_event && <p className="text-xs text-red mt-1">{fieldErrors.tanggal_event[0]}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div>
          <label className={labelClass}>Status Event *</label>
          <select name="status" value={form.status} onChange={handleChange} className={inputClass}>
            <option value="draft">Draft</option>
            <option value="buka">Buka</option>
            <option value="tutup">Tutup</option>
            <option value="selesai">Selesai</option>
          </select>
          {fieldErrors.status && <p className="text-xs text-red mt-1">{fieldErrors.status[0]}</p>}
        </div>

        <div>
          <label className={labelClass}>Poster Event (Opsional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full text-xs text-textGray font-body file:mr-3 file:py-2 file:px-3 file:rounded-[3px] file:border-0 file:text-xs file:font-semibold file:bg-sidebarActive file:text-purpleDark cursor-pointer"
          />
          {fieldErrors.poster && <p className="text-xs text-red mt-1">{fieldErrors.poster[0]}</p>}
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Preview poster"
              className="mt-3 h-32 w-auto rounded-[3px] border border-border object-cover"
            />
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 pt-3 border-t border-[#eee]">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 rounded-[3px] bg-purpleDark text-white text-sm font-body font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Event'}
        </button>
        <Link
          href="/admin/event"
          className="px-4 py-2 rounded-[3px] border border-border text-textGray text-sm font-body font-semibold hover:bg-[#fafafa]"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}