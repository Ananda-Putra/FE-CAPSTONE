'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function EyeToggleIcon({ visible }) {
  return visible ? (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
      />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
      />
    </svg>
  );
}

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
    <div className="min-h-screen bg-white grid grid-cols-1 lg:grid-cols-2 m-0 p-0 font-(family-name:--font-jakarta)">
      {/* Sisi Kiri: Hero Banner dengan Overlay */}
      <div
        className="relative min-h-87.5 lg:min-h-screen bg-cover bg-center flex items-center p-8 sm:p-12 lg:p-20 overflow-hidden"
        style={{ backgroundImage: "url('/aset/dokumentasi1.webp')" }}
      >
        <div className="absolute inset-0 bg-[#1e1742] opacity-85"></div>
        <div className="absolute inset-0 bg-linear-to-t from-[#1b1037] via-[#1e1742]/70 to-transparent"></div>

        <div className="relative z-10 max-w-lg text-white space-y-3">
          <p className="text-[#e05638] font-bold text-xs sm:text-sm tracking-widest uppercase">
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
            <span className="text-[#9e1c4e] font-bold text-xs tracking-widest uppercase block mb-1">
              DAFTAR
            </span>
            <h2 className="font-serif text-3xl font-bold text-[#1a1333] tracking-tight">
              Buat Akun
            </h2>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-md bg-red-50 border border-red-300 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}

          {info && (
            <div className="px-3.5 py-2.5 rounded-md bg-emerald-50 border border-emerald-300 text-emerald-700 text-xs font-semibold">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="fullname"
                className="block text-xs font-semibold text-gray-500 uppercase tracking-wider"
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
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-sm text-xs text-gray-700 placeholder-gray-300 focus:outline-none focus:border-[#1a1333] transition-all"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-gray-500 uppercase tracking-wider"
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
                  className="grow min-w-0 px-3.5 py-2.5 border border-gray-300 rounded-sm text-xs text-gray-700 placeholder-gray-300 focus:outline-none focus:border-[#1a1333] transition-all"
                />
                <button
                  type="button"
                  disabled={sendingOtp || cooldown > 0 || !form.email.trim()}
                  onClick={handleSendOtp}
                  className="shrink-0 px-3.5 py-2.5 bg-[#9e1c4e] hover:bg-[#831640] disabled:opacity-45 text-white text-[11px] font-bold tracking-wider uppercase rounded-sm transition-all cursor-pointer"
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
                  className="block text-xs font-semibold text-gray-500 uppercase tracking-wider"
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
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-sm text-xs font-bold tracking-[0.25em] text-gray-700 placeholder:font-normal placeholder:tracking-normal placeholder-gray-300 focus:outline-none focus:border-[#1a1333] transition-all"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="phone"
                  className="block text-xs font-semibold text-gray-500 uppercase tracking-wider"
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
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-sm text-xs text-gray-700 placeholder-gray-300 focus:outline-none focus:border-[#1a1333] transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-gray-500 uppercase tracking-wider"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    required
                    minLength={8}
                    placeholder="Masukkan Kata Sandi..."
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full pl-3.5 pr-9 py-2.5 border border-gray-300 rounded-sm text-xs text-gray-700 placeholder-gray-300 focus:outline-none focus:border-[#1a1333] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute inset-y-0 right-0 px-2.5 flex items-center text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    <EyeToggleIcon visible={showPassword} />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-semibold text-gray-500 uppercase tracking-wider"
                >
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirm-password"
                    required
                    minLength={8}
                    placeholder="Konfirmasi Kata Sandi..."
                    value={form.password_confirmation}
                    onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                    className="w-full pl-3.5 pr-9 py-2.5 border border-gray-300 rounded-sm text-xs text-gray-700 placeholder-gray-300 focus:outline-none focus:border-[#1a1333] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Sembunyikan konfirmasi kata sandi'
                        : 'Lihat konfirmasi kata sandi'
                    }
                    className="absolute inset-y-0 right-0 px-2.5 flex items-center text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    <EyeToggleIcon visible={showConfirmPassword} />
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || form.otp.length !== 6}
              className="w-full py-3 mt-4 bg-[#1c1236] hover:bg-[#2a1c50] text-white text-xs font-bold tracking-widest uppercase hover:shadow-lg rounded-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'MEMPROSES...' : 'DAFTAR'}
            </button>
          </form>

          <div className="text-xs text-gray-400 pt-1">
            <span>Sudah punya akun? </span>
            <Link href="/auth/login" className="text-[#9e1c4e] font-bold hover:underline transition">
              Masuk
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}