'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    otp: '',
    password: '',
    password_confirmation: '',
  });
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    try {
      const savedUser = JSON.parse(localStorage.getItem('user') || '{}');
      router.replace(savedUser?.role === 'admin' ? '/admin/dashboard' : '/public');
    } catch {
      router.replace('/public');
    }
  }, [router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleSendOtp() {
    const email = form.email.trim();
    if (!email) {
      setError('Masukkan alamat email terlebih dahulu sebelum meminta OTP.');
      return;
    }

    setSendingOtp(true);
    setError('');
    setInfo('');

    try {
      const res = await apiFetch('/otp/send', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setOtpSent(true);
      setCooldown(60);
      setInfo(res?.message || 'Kode OTP 6 digit telah dikirim ke email Anda.');
    } catch (err) {
      const firstFieldError = err?.errors ? Object.values(err.errors).flat()[0] : null;
      setError(firstFieldError || err.message || 'Gagal mengirim kode OTP.');
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.otp.length !== 6) {
      setError('Masukkan 6 digit kode OTP yang dikirim ke email Anda.');
      return;
    }

    if (form.password !== form.password_confirmation) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        otp: form.otp,
        password: form.password,
        password_confirmation: form.password_confirmation,
      };

      await apiFetch('/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      router.push('/auth/login');
    } catch (err) {
      const firstFieldError = err?.errors ? Object.values(err.errors).flat()[0] : null;
      setError(firstFieldError || err.message || 'Gagal mendaftarkan akun.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gading text-plum grid grid-cols-1 lg:grid-cols-2 m-0 p-0 font-body">
      {/* Sisi Kiri: Hero Banner dengan Overlay */}
      <div
        className="relative min-h-87.5 lg:min-h-screen bg-cover bg-center flex items-center p-8 sm:p-12 lg:p-20 overflow-hidden"
        style={{ backgroundImage: "url('/aset/dokumentasi1.webp')" }}
      >
        <div className="absolute inset-0 bg-plum opacity-85"></div>
        <div className="absolute inset-0 bg-linear-to-t from-plum via-plum/70 to-transparent"></div>

        <div className="relative z-10 max-w-lg text-white space-y-3">
          <p className="text-jingga font-semibold text-xs sm:text-sm tracking-widest uppercase">
            SELAMAT DATANG
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight text-white tracking-wide">
            Mulai Langkah Juaramu.
          </h1>
        </div>
      </div>

      {/* Sisi Kanan: Form Pendaftaran */}
      <div className="flex items-center justify-center p-8 sm:p-12 lg:p-16 bg-white">
        <div className="w-full max-w-md space-y-6">
          <div>
            <span className="text-magenta font-semibold text-xs tracking-widest uppercase block mb-1">
              DAFTAR
            </span>
            <h2 className="font-serif text-3xl font-semibold text-plum tracking-tight">
              Buat Akun
            </h2>
          </div>

          {error && (
            <div className="min-h-12 px-3.5 py-2.5 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
              {error}
            </div>
          )}

          {info && (
            <div className="min-h-12 px-3.5 py-2.5 rounded-none bg-sukses/10 border border-sukses text-sukses text-xs font-semibold">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="fullname"
                className="block text-xs font-semibold text-muted uppercase tracking-wider"
              >
                Nama Lengkap
              </label>
              <input
                type="text"
                id="fullname"
                required
                placeholder="Masukkan Nama Lengkap..."
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs text-plum placeholder:text-muted focus:outline-none focus:border-jingga transition-all"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-muted uppercase tracking-wider"
              >
                Email
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  id="email"
                  required
                  placeholder="Masukkan Alamat Email..."
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    if (otpSent) setOtpSent(false);
                  }}
                  className="min-h-12 grow min-w-0 px-3.5 py-2.5 border border-garis rounded-none text-xs text-plum placeholder:text-muted focus:outline-none focus:border-jingga transition-all"
                />
                <button
                  type="button"
                  disabled={sendingOtp || cooldown > 0 || !form.email.trim()}
                  onClick={handleSendOtp}
                  className="inline-flex items-center justify-center shrink-0 px-3.5 py-2.5 bg-magenta hover:bg-plum disabled:opacity-45 text-white text-[11px] font-semibold tracking-wider uppercase rounded-none transition-all cursor-pointer min-h-12"
                >
                  {sendingOtp
                    ? 'MENGIRIM...'
                    : cooldown > 0
                      ? `ULANG (${cooldown}S)`
                      : otpSent
                        ? 'KIRIM ULANG'
                        : 'KIRIM OTP'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="otp"
                  className="block text-xs font-semibold text-muted uppercase tracking-wider"
                >
                  Kode OTP
                </label>
                <input
                  type="text"
                  id="otp"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="6 Digit Kode..."
                  value={form.otp}
                  onChange={(e) =>
                    setForm({ ...form, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })
                  }
                  className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs font-semibold tracking-[0.25em] text-plum placeholder:font-normal placeholder:tracking-normal placeholder:text-muted focus:outline-none focus:border-jingga transition-all"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="phone"
                  className="block text-xs font-semibold text-muted uppercase tracking-wider"
                >
                  No. HP / WA
                </label>
                <input
                  type="tel"
                  id="phone"
                  inputMode="numeric"
                  maxLength={15}
                  placeholder="Contoh: 0812xxxx..."
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 15) })
                  }
                  className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs text-plum placeholder:text-muted focus:outline-none focus:border-jingga transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-muted uppercase tracking-wider"
                >
                  Kata Sandi
                </label>
                <input
                  type="password"
                  id="password"
                  required
                  minLength={8}
                  placeholder="Masukkan Kata Sandi..."
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs text-plum placeholder:text-muted focus:outline-none focus:border-jingga transition-all"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-semibold text-muted uppercase tracking-wider"
                >
                  Konfirmasi Kata Sandi
                </label>
                <input
                  type="password"
                  id="confirm-password"
                  required
                  minLength={8}
                  placeholder="Konfirmasi Kata Sandi..."
                  value={form.password_confirmation}
                  onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                  className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-xs text-plum placeholder:text-muted focus:outline-none focus:border-jingga transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || form.otp.length !== 6}
              className="inline-flex items-center justify-center w-full py-3 mt-4 bg-plum hover:bg-magenta text-white text-xs font-semibold tracking-widest uppercase hover:shadow-lg rounded-none transition-all disabled:opacity-50 cursor-pointer min-h-12"
            >
              {loading ? 'MEMPROSES...' : 'DAFTAR'}
            </button>
          </form>

          <div className="text-xs text-muted pt-1">
            <span>Sudah punya akun? </span>
            <Link href="/auth/login" className="text-magenta font-semibold hover:underline transition">
              Masuk
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}