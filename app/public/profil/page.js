'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import AddressManager, { useAddresses } from '@/app/components/public/AddressManager';
import { API_URL, apiFetch } from '@/lib/api';
import useCatalog from '../useCatalog';

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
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

function HistoryList({ history, setPage, emptyMessage, children }) {
  const { items, meta, loading, error, retry } = history;
  if (loading) return <p role="status" className="text-sm text-muted">Memuat riwayat...</p>;
  if (error) {
    return (
      <div role="alert" className="text-sm text-error">
        Gagal memuat riwayat.
        <button type="button" onClick={retry} className="ml-3 underline cursor-pointer">
          Coba lagi
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="border border-garis p-10 text-center text-sm text-muted bg-white">
          {emptyMessage}
        </div>
      ) : children}
      {meta.last_page > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>Halaman {meta.current_page} dari {meta.last_page}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={meta.current_page <= 1}
              onClick={() => setPage(meta.current_page - 1)}
              className="min-h-12 px-3.5 border border-garis font-semibold disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => setPage(meta.current_page + 1)}
              className="min-h-12 px-3.5 border border-garis font-semibold disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProfilAkunPage() {
  const router = useRouter();

  const [tab, setTab] = useState('profil');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [profileForm, setProfileForm] = useState({ name: '', email: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedEmail, setSavedEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const otpDialog = useRef(null);
  const [otpMessage, setOtpMessage] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const newEmail = profileForm.email.trim().toLowerCase();
  const emailChanged = newEmail !== savedEmail.toLowerCase();

  useEffect(() => {
    if (!otpCooldown) return;
    const timer = setTimeout(() => setOtpCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  const [registrationPage, setRegistrationPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);
  const registrations = useCatalog(loading ? null : 'registrations', registrationPage);
  const orders = useCatalog(loading ? null : 'orders', orderPage);
  const addressBook = useAddresses();
  const [downloadingCertId, setDownloadingCertId] = useState(null);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      router.replace('/auth/login');
      return;
    }

    apiFetch('/me').then((meRes) => {
      const u = meRes?.user || meRes || {};
      localStorage.setItem('user', JSON.stringify(u));
      setSavedEmail(u.email || '');
      setEmailOtp('');
      setProfileForm({
        name: u.name || '',
        email: u.email || '',
        phone: u.phone || '',
      });

      setLoading(false);
    }).catch(() => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.replace('/auth/login');
    });
  }, [router]);

  async function handleSendEmailOtp() {
    setSendingOtp(true);
    setOtpMessage('');
    try {
      await apiFetch('/me/email-otp', {
        method: 'POST',
        body: JSON.stringify({ email: newEmail }),
      });
      setEmailOtp('');
      setOtpCooldown(60);
      setOtpMessage('Kode OTP telah dikirim dan berlaku selama 5 menit.');
    } catch (err) {
      if (err.status === 429 && err.data?.retry_after) setOtpCooldown(err.data.retry_after);
      setOtpMessage(getErrorMessage(err, 'Gagal mengirim kode OTP.'));
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleUpdateProfile(e, verifying = false) {
    e.preventDefault();
    if (sendingOtp || savingProfile) return;
    const name = normalizeSpaces(profileForm.name);
    if (!/^[\p{L} ]+$/u.test(name)) {
      setFeedback({ type: 'error', text: 'Nama lengkap hanya boleh berisi huruf dan spasi.' });
      return;
    }
    if (profileForm.phone && !/^\d{1,20}$/.test(profileForm.phone)) {
      setFeedback({ type: 'error', text: 'Nomor handphone hanya boleh berisi angka (maksimal 20 digit).' });
      return;
    }
    setFeedback({ type: '', text: '' });
    if (emailChanged && !verifying) {
      setOtpMessage('');
      otpDialog.current.showModal();
      return;
    }
    if (emailChanged && emailOtp.length !== 6) return;
    setSavingProfile(true);
    setOtpMessage('');

    try {
      const res = await apiFetch('/me', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          ...(emailChanged && { email: newEmail, otp: emailOtp }),
          phone: profileForm.phone.trim() || null,
        }),
      });
      const updatedUser = res?.user || res;
      if (updatedUser) {
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setSavedEmail(updatedUser.email);
        setProfileForm({
          name: updatedUser.name,
          email: updatedUser.email,
          phone: updatedUser.phone || '',
        });
        setEmailOtp('');
      }
      otpDialog.current?.close();
      window.dispatchEvent(new Event('auth-updated'));
      setFeedback({ type: 'success', text: 'Profil berhasil diperbarui.' });
    } catch (err) {
      const text = getErrorMessage(err, 'Gagal memperbarui profil.');
      if (verifying) setOtpMessage(text);
      else setFeedback({ type: 'error', text });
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

  return (
    <div className="max-w-300 mx-auto px-5 pt-10 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-magenta text-xs font-semibold uppercase tracking-wider block mb-1">
            AKUN SAYA
          </span>
          <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px]">
            Dashboard Peserta
          </h1>
        </div>
      </div>

      {/* Tab Navigasi */}
      <div className="flex flex-wrap gap-2 border-b border-garis pb-4 mb-8">
        {[
          { key: 'profil', label: 'Data Diri' },
          { key: 'event', label: 'Event Saya', total: registrations.meta.total },
          { key: 'pesanan', label: 'Pesanan Buku', total: orders.meta.total },
          { key: 'alamat', label: `Alamat (${addressBook.addresses.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key);
              setFeedback({ type: '', text: '' });
            }}
            className={`inline-flex items-center justify-center px-4 py-2 rounded-none text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.key
                ? 'bg-plum text-white'
                : 'bg-gading text-muted hover:bg-garis'
            } min-h-12`}
          >
            {t.label}{t.total != null && ` (${t.total})`}
          </button>
        ))}
      </div>

      {feedback.text && (
        <div
          className={`min-h-12 mb-6 px-4 py-3 rounded-none text-xs font-semibold border ${
            feedback.type === 'success'
              ? 'bg-sukses/10 border-sukses text-sukses'
              : 'bg-error/10 border-error text-error'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Memuat data akun...</p>
      ) : (
        <>
          {/* TAB 1: DATA DIRI */}
          {tab === 'profil' && (
            <div className="max-w-150 border border-garis rounded-none p-7 bg-white">
              <h2 className="text-lg font-semibold text-plum mb-5">Informasi Akun</h2>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label htmlFor="profile-name" className="block text-xs font-semibold text-muted mb-1">Nama Lengkap</label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    maxLength={255}
                    disabled={savingProfile}
                    autoComplete="name"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({
                      ...profileForm,
                      name: e.target.value.normalize('NFC').replace(/[^\p{L} ]/gu, '').trimStart(),
                    })}
                    className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="profile-email" className="block text-xs font-semibold text-muted mb-1">Email</label>
                  <input
                    id="profile-email"
                    name="email"
                    type="email"
                    required
                    maxLength={255}
                    autoComplete="email"
                    disabled={savingProfile || sendingOtp}
                    value={profileForm.email}
                    onChange={(e) => {
                      setProfileForm({ ...profileForm, email: e.target.value });
                      setEmailOtp('');
                      setFeedback({ type: '', text: '' });
                    }}
                    className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="profile-phone" className="block text-xs font-semibold text-muted mb-1">
                    No. Handphone / WhatsApp
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    disabled={savingProfile}
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: sanitizeDigits(e.target.value, 20) })}
                    className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center justify-center bg-plum hover:bg-magenta text-white px-6 py-3 rounded-none text-xs font-semibold uppercase tracking-wider cursor-pointer min-h-12"
                >
                  {savingProfile ? 'MENYIMPAN...' : 'SIMPAN PERUBAHAN'}
                </button>
              </form>
            </div>
          )}

          {tab === 'profil' && emailChanged && (
            <dialog
              ref={otpDialog}
              aria-labelledby="otp-title"
              onCancel={(e) => { if (savingProfile) e.preventDefault(); }}
              onClose={() => setEmailOtp('')}
              className="m-auto w-full max-w-sm border border-garis bg-white p-6 backdrop:bg-black/40"
            >
              <form onSubmit={(e) => handleUpdateProfile(e, true)} className="space-y-4">
                <h2 id="otp-title" className="text-lg font-semibold text-plum">Verifikasi Perubahan Email</h2>
                <p className="text-xs text-muted leading-relaxed break-words">
                  Kirim kode ke email lama <strong>{savedEmail}</strong> untuk menyetujui perubahan ke <strong>{newEmail}</strong>.
                </p>
                <button
                  type="button"
                  onClick={handleSendEmailOtp}
                  disabled={savingProfile || sendingOtp || otpCooldown > 0}
                  className="text-xs font-semibold text-magenta cursor-pointer disabled:opacity-50"
                >
                  {sendingOtp ? 'MENGIRIM...' : otpCooldown ? `KIRIM ULANG (${otpCooldown}s)` : 'KIRIM OTP'}
                </button>
                <div>
                  <label htmlFor="profile-otp" className="block text-xs font-semibold text-muted mb-1">Kode OTP</label>
                  <input
                    id="profile-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    pattern="[0-9]{6}"
                    placeholder="6 digit OTP"
                    disabled={savingProfile || sendingOtp}
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(sanitizeDigits(e.target.value, 6))}
                    className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
                {otpMessage && <p role="status" className="text-xs text-plum">{otpMessage}</p>}
                <div className="flex justify-end gap-4">
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={() => otpDialog.current.close()}
                    className="text-xs font-semibold text-muted cursor-pointer"
                  >
                    BATAL
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile || sendingOtp || emailOtp.length !== 6}
                    className="min-h-12 bg-plum hover:bg-magenta text-white px-6 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingProfile ? 'MENYIMPAN...' : 'VERIFIKASI & SIMPAN'}
                  </button>
                </div>
              </form>
            </dialog>
          )}

          {/* TAB 2: EVENT SAYA & SERTIFIKAT */}
          {tab === 'event' && (
            <HistoryList
              history={registrations}
              setPage={setRegistrationPage}
              emptyMessage="Kamu belum mendaftar event apa pun."
            >
              {registrations.items.map((reg) => (
                <div
                  key={reg.id}
                  className="border border-garis rounded-none p-5 bg-white flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-semibold text-magenta uppercase">
                      {reg.kode} · {reg.status}
                    </span>
                    <h3 className="text-base font-semibold text-plum mt-0.5">
                      {reg.event?.judul || 'Kompetisi'}
                    </h3>
                    <p className="text-xs text-muted mt-1">
                      Peserta: <strong className="text-plum">{reg.nama_lengkap}</strong> ·{' '}
                      {reg.subject?.nama || '-'} ({reg.jenjang})
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/public/pendaftaran/${reg.id}`}
                      className="inline-flex items-center justify-center border border-garis hover:bg-gading px-4 py-2 rounded-none text-xs font-semibold uppercase text-muted min-h-12"
                    >
                      {reg.status === 'menunggu_bayar' ? 'Bayar Sekarang' : 'Detail / Kartu'}
                    </Link>

                    {reg.status === 'lunas' && (
                      <button
                        type="button"
                        disabled={downloadingCertId === reg.id}
                        onClick={() => handleDownloadCertificate(reg)}
                        className="inline-flex items-center justify-center bg-jingga hover:bg-jingga text-white px-4 py-2 rounded-none text-xs font-semibold uppercase cursor-pointer min-h-12"
                      >
                        {downloadingCertId === reg.id ? 'Mengunduh...' : 'Unduh Sertifikat'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </HistoryList>
          )}

          {/* TAB 3: PESANAN BUKU */}
          {tab === 'pesanan' && (
            <HistoryList
              history={orders}
              setPage={setOrderPage}
              emptyMessage="Belum ada riwayat pesanan buku."
            >
              {orders.items.map((ord) => (
                <div
                  key={ord.id}
                  className="border border-garis rounded-none p-5 bg-white flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-semibold text-magenta uppercase">
                      {ord.kode} · {ord.status}
                    </span>
                    <div className="text-sm font-semibold text-plum mt-1">
                      {(ord.items || [])
                        .map((it) => `${it.book?.judul || 'Buku'} (${it.qty}x)`)
                        .join(', ')}
                    </div>
                    <div className="text-xs text-muted mt-1">
                      Total:{' '}
                      <strong className="text-plum">{formatRupiah(ord.total_harga)}</strong>
                    </div>
                  </div>

                  <Link
                    href={`/public/pesanan/${ord.id}`}
                    className="inline-flex items-center justify-center bg-plum hover:bg-magenta text-white px-4 py-2 rounded-none text-xs font-semibold uppercase min-h-12"
                  >
                    Lihat Status
                  </Link>
                </div>
              ))}
            </HistoryList>
          )}

          {/* TAB 4: ALAMAT PENGIRIMAN */}
          {tab === 'alamat' && <AddressManager {...addressBook} profile />}
        </>
      )}
    </div>
  );
}
