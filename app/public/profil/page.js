'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { API_URL, apiFetch } from '@/lib/api';

const LETTERS_ONLY_REGEX = /^[A-Za-z\s]+$/;
const PHONE_REGEX = /^[0-9]{10,15}$/;
const POSTAL_REGEX = /^[0-9]{5}$/;

const EMPTY_ADDR_FORM = {
  label: 'Rumah',
  penerima: '',
  no_hp: '',
  provinsi: '',
  kota: '',
  kecamatan: '',
  kode_pos: '',
  alamat_lengkap: '',
  is_default: false,
};

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
}

function sanitizeLetters(val) {
  return val.replace(/[^A-Za-z\s]/g, '');
}

function sanitizeDigits(val, maxLen) {
  return val.replace(/\D/g, '').slice(0, maxLen);
}

function normalizeSpaces(val) {
  return val.replace(/\s+/g, ' ').trim();
}

function getErrorMessage(err, fallback) {
  const firstFieldError = err?.errors ? Object.values(err.errors).flat()[0] : null;
  return firstFieldError || err?.message || fallback;
}

function validateAddress(addr) {
  if (!LETTERS_ONLY_REGEX.test(addr.penerima)) {
    return 'Nama penerima hanya boleh berisi huruf dan spasi.';
  }
  if (!PHONE_REGEX.test(addr.no_hp)) {
    return 'No. telepon hanya boleh berisi angka (10–15 digit).';
  }
  if (!LETTERS_ONLY_REGEX.test(addr.provinsi)) {
    return 'Provinsi hanya boleh berisi huruf dan spasi.';
  }
  if (!LETTERS_ONLY_REGEX.test(addr.kota)) {
    return 'Kota/Kabupaten hanya boleh berisi huruf dan spasi.';
  }
  if (!LETTERS_ONLY_REGEX.test(addr.kecamatan)) {
    return 'Kecamatan hanya boleh berisi huruf dan spasi.';
  }
  if (!POSTAL_REGEX.test(addr.kode_pos)) {
    return 'Kode pos harus berisi tepat 5 digit angka.';
  }
  if (!addr.alamat_lengkap) {
    return 'Alamat lengkap wajib diisi.';
  }
  return null;
}

export default function ProfilAkunPage() {
  const router = useRouter();

  const [tab, setTab] = useState('profil');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [profileForm, setProfileForm] = useState({ name: '', email: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [registrations, setRegistrations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [downloadingCertId, setDownloadingCertId] = useState(null);

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR_FORM);

  const loadAllData = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      router.replace('/auth/login');
      return;
    }

    setLoading(true);
    try {
      const [meRes, regRes, ordRes, addrRes] = await Promise.all([
        apiFetch('/me'),
        apiFetch('/registrations').catch(() => ({ data: [] })),
        apiFetch('/orders').catch(() => ({ data: [] })),
        apiFetch('/addresses').catch(() => []),
      ]);

      const u = meRes?.user || meRes || {};
      localStorage.setItem('user', JSON.stringify(u));
      setProfileForm({
        name: u.name || '',
        email: u.email || '',
        phone: u.phone || '',
      });

      setRegistrations(Array.isArray(regRes) ? regRes : regRes?.data || []);
      setOrders(Array.isArray(ordRes) ? ordRes : ordRes?.data || []);
      setAddresses(Array.isArray(addrRes) ? addrRes : addrRes?.data || []);
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.replace('/auth/login');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  async function handleUpdateProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback({ type: '', text: '' });

    try {
      const res = await apiFetch('/me', {
        method: 'PUT',
        body: JSON.stringify({
          name: profileForm.name.trim(),
          email: profileForm.email.trim(),
          phone: profileForm.phone.trim() || null,
        }),
      });
      const updatedUser = res?.user || res;
      if (updatedUser) {
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
      window.dispatchEvent(new Event('auth-updated'));
      setFeedback({ type: 'success', text: 'Profil berhasil diperbarui.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getErrorMessage(err, 'Gagal memperbarui profil.'),
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleDownloadCertificate(reg) {
    setDownloadingCertId(reg.id);
    setFeedback({ type: '', text: '' });

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/registrations/${reg.id}/certificate`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/pdf, application/json',
        },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Sertifikat belum tersedia untuk pendaftaran ini.');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Sertifikat-${reg.kode || reg.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setDownloadingCertId(null);
    }
  }

  async function handleAddAddress(e) {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    const cleaned = {
      ...addrForm,
      penerima: normalizeSpaces(addrForm.penerima),
      no_hp: addrForm.no_hp.trim(),
      provinsi: normalizeSpaces(addrForm.provinsi),
      kota: normalizeSpaces(addrForm.kota),
      kecamatan: normalizeSpaces(addrForm.kecamatan),
      kode_pos: addrForm.kode_pos.trim(),
      alamat_lengkap: addrForm.alamat_lengkap.trim(),
    };

    const validationError = validateAddress(cleaned);
    if (validationError) {
      setFeedback({ type: 'error', text: validationError });
      return;
    }

    setSavingAddr(true);
    try {
      await apiFetch('/addresses', {
        method: 'POST',
        body: JSON.stringify(cleaned),
      });
      setShowAddrForm(false);
      setAddrForm(EMPTY_ADDR_FORM);
      setFeedback({ type: 'success', text: 'Alamat berhasil ditambahkan.' });
      await loadAllData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getErrorMessage(err, 'Gagal menambah alamat.'),
      });
    } finally {
      setSavingAddr(false);
    }
  }

  async function handleSetDefaultAddress(addrId) {
    setFeedback({ type: '', text: '' });
    try {
      await apiFetch(`/addresses/${addrId}/default`, { method: 'PATCH' });
      await loadAllData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getErrorMessage(err, 'Gagal mengatur alamat utama.'),
      });
    }
  }

  async function handleDeleteAddress(addrId) {
    if (!window.confirm('Hapus alamat ini?')) return;
    setFeedback({ type: '', text: '' });
    try {
      await apiFetch(`/addresses/${addrId}`, { method: 'DELETE' });
      await loadAllData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getErrorMessage(err, 'Gagal menghapus alamat.'),
      });
    }
  }

  return (
    <div className="max-w-285 mx-auto px-5 pt-10 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-[#db2777] text-xs font-bold uppercase tracking-wider block mb-1">
            AKUN SAYA
          </span>
          <h1 className="text-[2rem] font-extrabold text-[#2b0c3d] tracking-[-0.5px]">
            Dashboard Peserta
          </h1>
        </div>
      </div>

      {/* Tab Navigasi */}
      <div className="flex flex-wrap gap-2 border-b border-[#e5e7eb] pb-4 mb-8">
        {[
          { key: 'profil', label: 'Data Diri' },
          { key: 'event', label: `Event Saya (${registrations.length})` },
          { key: 'pesanan', label: `Pesanan Buku (${orders.length})` },
          { key: 'alamat', label: `Alamat (${addresses.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key);
              setFeedback({ type: '', text: '' });
            }}
            className={`px-4 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              tab === t.key
                ? 'bg-[#24143a] text-white'
                : 'bg-[#f3f4f6] text-[#374151] hover:bg-gray-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback.text && (
        <div
          className={`mb-6 px-4 py-3 rounded-md text-xs font-semibold border ${
            feedback.type === 'success'
              ? 'bg-[#f0fdf4] border-[#10b981] text-[#065f46]'
              : 'bg-red-50 border-red-300 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#6b7280]">Memuat data akun...</p>
      ) : (
        <>
          {/* TAB 1: DATA DIRI */}
          {tab === 'profil' && (
            <div className="max-w-150 border border-[#e5e7eb] rounded-lg p-6 sm:p-8 bg-white">
              <h2 className="text-lg font-extrabold text-[#2b0c3d] mb-5">Informasi Akun</h2>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-[#d1d5db] rounded-md text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-[#d1d5db] rounded-md text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">
                    No. Handphone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-[#d1d5db] rounded-md text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-[#24143a] hover:bg-[#331b57] text-white px-6 py-3 rounded-md text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  {savingProfile ? 'MENYIMPAN...' : 'SIMPAN PERUBAHAN'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: EVENT SAYA & SERTIFIKAT */}
          {tab === 'event' && (
            <div className="space-y-4">
              {registrations.length === 0 ? (
                <div className="border border-[#e5e7eb] rounded-lg p-10 text-center text-sm text-[#6b7280] bg-white">
                  Kamu belum mendaftar event apa pun.
                </div>
              ) : (
                registrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="border border-[#e5e7eb] rounded-lg p-5 bg-white flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <span className="text-xs font-extrabold text-[#db2777] uppercase">
                        {reg.kode} · {reg.status}
                      </span>
                      <h3 className="text-base font-bold text-[#2b0c3d] mt-0.5">
                        {reg.event?.judul || 'Kompetisi'}
                      </h3>
                      <p className="text-xs text-[#6b7280] mt-1">
                        Peserta: <strong className="text-[#111827]">{reg.nama_lengkap}</strong> ·{' '}
                        {reg.subject?.nama || '-'} ({reg.jenjang})
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/public/pendaftaran/${reg.id}`}
                        className="border border-[#d1d5db] hover:bg-gray-50 px-4 py-2 rounded-md text-xs font-bold uppercase text-[#374151]"
                      >
                        {reg.status === 'menunggu_bayar' ? 'Bayar Sekarang' : 'Detail / Kartu'}
                      </Link>

                      {reg.status === 'lunas' && (
                        <button
                          type="button"
                          disabled={downloadingCertId === reg.id}
                          onClick={() => handleDownloadCertificate(reg)}
                          className="bg-[#f97316] hover:bg-[#ea580c] text-white px-4 py-2 rounded-md text-xs font-bold uppercase cursor-pointer"
                        >
                          {downloadingCertId === reg.id ? 'Mengunduh...' : 'Unduh Sertifikat'}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: PESANAN BUKU */}
          {tab === 'pesanan' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="border border-[#e5e7eb] rounded-lg p-10 text-center text-sm text-[#6b7280] bg-white">
                  Belum ada riwayat pesanan buku.
                </div>
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="border border-[#e5e7eb] rounded-lg p-5 bg-white flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <span className="text-xs font-extrabold text-[#db2777] uppercase">
                        {ord.kode} · {ord.status}
                      </span>
                      <div className="text-sm font-bold text-[#111827] mt-1">
                        {(ord.items || [])
                          .map((it) => `${it.book?.judul || 'Buku'} (${it.qty}x)`)
                          .join(', ')}
                      </div>
                      <div className="text-xs text-[#6b7280] mt-1">
                        Total:{' '}
                        <strong className="text-[#111827]">{formatRupiah(ord.total_harga)}</strong>
                      </div>
                    </div>

                    <Link
                      href={`/public/pesanan/${ord.id}`}
                      className="bg-[#24143a] hover:bg-[#331b57] text-white px-4 py-2 rounded-md text-xs font-bold uppercase"
                    >
                      Lihat Status
                    </Link>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: ALAMAT PENGIRIMAN */}
          {tab === 'alamat' && (
            <div>
              <div className="mb-4">
                <button
                  type="button"
                  onClick={() => setShowAddrForm(!showAddrForm)}
                  className="bg-[#24143a] text-white px-5 py-2.5 rounded-md text-xs font-bold uppercase cursor-pointer"
                >
                  {showAddrForm ? 'Tutup Form' : '+ Tambah Alamat'}
                </button>
              </div>

              {showAddrForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="border border-[#e5e7eb] rounded-lg p-6 bg-white mb-6 space-y-3 max-w-162.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Nama Penerima *"
                      value={addrForm.penerima}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, penerima: sanitizeLetters(e.target.value) })
                      }
                      className="px-3 py-2 border border-[#d1d5db] rounded-sm text-xs"
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      required
                      placeholder="No. Telepon (10–15 angka) *"
                      value={addrForm.no_hp}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, no_hp: sanitizeDigits(e.target.value, 15) })
                      }
                      className="px-3 py-2 border border-[#d1d5db] rounded-sm text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Provinsi *"
                      value={addrForm.provinsi}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, provinsi: sanitizeLetters(e.target.value) })
                      }
                      className="px-3 py-2 border border-[#d1d5db] rounded-sm text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Kota / Kabupaten *"
                      value={addrForm.kota}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, kota: sanitizeLetters(e.target.value) })
                      }
                      className="px-3 py-2 border border-[#d1d5db] rounded-sm text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Kecamatan *"
                      value={addrForm.kecamatan}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, kecamatan: sanitizeLetters(e.target.value) })
                      }
                      className="px-3 py-2 border border-[#d1d5db] rounded-sm text-xs"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      required
                      placeholder="Kode Pos (5 digit) *"
                      value={addrForm.kode_pos}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, kode_pos: sanitizeDigits(e.target.value, 5) })
                      }
                      className="px-3 py-2 border border-[#d1d5db] rounded-sm text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    placeholder="Alamat Lengkap (Jalan, RT/RW, Nomor Rumah) *"
                    value={addrForm.alamat_lengkap}
                    onChange={(e) => setAddrForm({ ...addrForm, alamat_lengkap: e.target.value })}
                    className="w-full px-3 py-2 border border-[#d1d5db] rounded-sm text-xs"
                  />
                  <button
                    type="submit"
                    disabled={savingAddr}
                    className="bg-[#f97316] text-white px-5 py-2.5 rounded-md text-xs font-bold uppercase cursor-pointer"
                  >
                    {savingAddr ? 'Menyimpan...' : 'Simpan Alamat'}
                  </button>
                </form>
              )}

              {addresses.length === 0 && !showAddrForm ? (
                <div className="border border-[#e5e7eb] rounded-lg p-10 text-center text-sm text-[#6b7280] bg-white">
                  Belum ada alamat pengiriman tersimpan.
                </div>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="border border-[#e5e7eb] rounded-lg p-5 bg-white flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-sm text-[#111827]">{addr.penerima}</strong>
                          <span className="text-xs text-[#6b7280]">({addr.no_hp})</span>
                          {addr.is_default && (
                            <span className="bg-[#a7f3d0] text-[#065f46] text-[0.68rem] font-bold px-2 py-0.5 rounded-sm">
                              Utama
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6b7280] mt-1">
                          {addr.alamat_lengkap}, {addr.kecamatan}, {addr.kota}, {addr.provinsi}{' '}
                          {addr.kode_pos}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        {!addr.is_default && (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultAddress(addr.id)}
                            className="border border-[#d1d5db] px-3 py-1.5 rounded-sm text-xs font-bold text-[#374151] cursor-pointer"
                          >
                            Jadikan Utama
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="border border-red-200 text-red-600 px-3 py-1.5 rounded-sm text-xs font-bold cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}