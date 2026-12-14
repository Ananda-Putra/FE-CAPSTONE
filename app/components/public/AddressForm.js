'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';

const AddressMapPicker = dynamic(() => import('./AddressMapPicker'), { ssr: false });

const LETTERS_ONLY_REGEX = /^[A-Za-z\s]+$/;
const PHONE_REGEX = /^[0-9]{10,15}$/;
const POSTAL_REGEX = /^[0-9]{5}$/;

function sanitizeLetters(val) {
  return val.replace(/[^A-Za-z\s]/g, '');
}
function sanitizeDigits(val, maxLen) {
  return val.replace(/[^0-9]/g, '').slice(0, maxLen);
}
function normalizeSpaces(val) {
  return val.trim().replace(/\s+/g, ' ');
}

function validateAddress(addr) {
  if (!LETTERS_ONLY_REGEX.test(addr.penerima)) return 'Nama penerima hanya boleh berisi huruf dan spasi.';
  if (!PHONE_REGEX.test(addr.no_hp)) return 'Nomor HP harus 10-15 digit angka.';
  if (!LETTERS_ONLY_REGEX.test(addr.provinsi)) return 'Provinsi hanya boleh berisi huruf dan spasi.';
  if (!LETTERS_ONLY_REGEX.test(addr.kota)) return 'Kota/Kabupaten hanya boleh berisi huruf dan spasi.';
  if (!LETTERS_ONLY_REGEX.test(addr.kecamatan)) return 'Kecamatan hanya boleh berisi huruf dan spasi.';
  if (!POSTAL_REGEX.test(addr.kode_pos)) return 'Kode pos harus 5 digit angka.';
  if (!addr.alamat_lengkap) return 'Alamat lengkap wajib diisi.';
  return null;
}

export const EMPTY_ADDR_FORM = {
  label: 'Rumah',
  penerima: '',
  no_hp: '',
  provinsi: '',
  kota: '',
  kecamatan: '',
  kode_pos: '',
  alamat_lengkap: '',
  latitude: null,
  longitude: null,
  is_default: false,
};

export default function AddressForm({ initialValues, onSubmit, onCancel, submitting, submitLabel = 'SIMPAN', compact = false }) {
  const [form, setForm] = useState({ ...EMPTY_ADDR_FORM, ...initialValues });
  const [error, setError] = useState('');

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  }

  function handleAddressSelect(data) {
    setForm((prev) => ({ ...prev, ...data }));
    if (error) setError('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = {
      ...form,
      penerima: normalizeSpaces(form.penerima),
      no_hp: form.no_hp.trim(),
      provinsi: normalizeSpaces(form.provinsi),
      kota: normalizeSpaces(form.kota),
      kecamatan: normalizeSpaces(form.kecamatan),
      kode_pos: form.kode_pos.trim(),
      alamat_lengkap: form.alamat_lengkap.trim(),
    };

    const validationError = validateAddress(cleaned);
    if (validationError) {
      setError(validationError);
      return;
    }

    onSubmit(cleaned);
  }

  if (compact) {
    const rows = [
      [['penerima', 'Nama Penerima *'], ['no_hp', 'No. Telepon (10–15 angka) *', 15]],
      [['provinsi', 'Provinsi *'], ['kota', 'Kota / Kabupaten *']],
      [['kecamatan', 'Kecamatan *'], ['kode_pos', 'Kode Pos (5 digit) *', 5]],
    ];
    return (
      <form onSubmit={handleSubmit} className="border border-garis rounded-none p-7 bg-white mb-6 space-y-3 max-w-162.5">
        {error && <p role="alert" className="text-xs font-semibold text-error">{error}</p>}
        {rows.map((row) => (
          <div key={row[0][0]} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {row.map(([field, placeholder, digits]) => (
              <input
                key={field}
                type={field === 'no_hp' ? 'tel' : 'text'}
                inputMode={digits ? 'numeric' : undefined}
                maxLength={digits}
                required
                placeholder={placeholder}
                value={form[field]}
                onChange={(e) => updateField(field, digits
                  ? sanitizeDigits(e.target.value, digits)
                  : sanitizeLetters(e.target.value))}
                className="min-h-12 px-3 py-2 border border-garis rounded-none text-xs"
              />
            ))}
          </div>
        ))}
        <textarea
          rows={2}
          required
          placeholder="Alamat Lengkap (Jalan, RT/RW, Nomor Rumah) *"
          value={form.alamat_lengkap}
          onChange={(e) => updateField('alamat_lengkap', e.target.value)}
          className="min-h-12 w-full px-3 py-2 border border-garis rounded-none text-xs"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center bg-jingga text-white px-5 py-2.5 rounded-none text-xs font-semibold uppercase cursor-pointer min-h-12"
        >
          {submitting ? 'Menyimpan...' : 'Simpan Alamat'}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <div role="alert" className="min-h-12 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-muted mb-1">Label Alamat</label>
        <input
          type="text"
          value={form.label}
          onChange={(e) => updateField('label', e.target.value)}
          placeholder="Rumah, Kos, Kantor, dll"
          className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs"
        />
      </div>

      <AddressMapPicker onAddressSelect={handleAddressSelect} initialLat={form.latitude || undefined} initialLng={form.longitude || undefined} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-muted mb-1">Nama Penerima *</label>
          <input type="text" required value={form.penerima}
            onChange={(e) => updateField('penerima', sanitizeLetters(e.target.value))}
            className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-muted mb-1">Telepon *</label>
          <input type="tel" inputMode="numeric" maxLength={15} required placeholder="10–15 digit angka" value={form.no_hp}
            onChange={(e) => updateField('no_hp', sanitizeDigits(e.target.value, 15))}
            className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-muted mb-1">Provinsi *</label>
          <input type="text" required value={form.provinsi}
            onChange={(e) => updateField('provinsi', sanitizeLetters(e.target.value))}
            className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-muted mb-1">Kota *</label>
          <input type="text" required value={form.kota}
            onChange={(e) => updateField('kota', sanitizeLetters(e.target.value))}
            className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-muted mb-1">Kecamatan *</label>
          <input type="text" required value={form.kecamatan}
            onChange={(e) => updateField('kecamatan', sanitizeLetters(e.target.value))}
            className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-muted mb-1">Kode Pos *</label>
          <input type="text" inputMode="numeric" maxLength={5} required placeholder="5 digit angka" value={form.kode_pos}
            onChange={(e) => updateField('kode_pos', sanitizeDigits(e.target.value, 5))}
            className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-muted mb-1">Alamat Lengkap *</label>
        <textarea rows={2} required value={form.alamat_lengkap}
          onChange={(e) => updateField('alamat_lengkap', e.target.value)}
          className="min-h-12 w-full px-3 py-2 border border-garis rounded-none text-xs" />
      </div>

      <label className="flex items-center gap-2 text-xs text-muted pt-1">
        <input type="checkbox" checked={form.is_default} onChange={(e) => updateField('is_default', e.target.checked)} />
        Jadikan Alamat Utama
      </label>

      <div className="flex justify-end gap-3 pt-4">
        <button type="button" onClick={onCancel}
          className="inline-flex items-center justify-center px-6 py-2.5 border border-garis rounded-none text-xs font-semibold uppercase text-muted cursor-pointer min-h-12">
          BATAL
        </button>
        <button type="submit" disabled={submitting}
          className="inline-flex items-center justify-center px-6 py-2.5 bg-plum text-white rounded-none text-xs font-semibold uppercase cursor-pointer disabled:opacity-50 min-h-12">
          {submitting ? 'MENYIMPAN...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
