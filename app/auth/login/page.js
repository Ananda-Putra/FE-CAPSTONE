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

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await apiFetch('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (res?.token) {
        localStorage.setItem('token', res.token);
      }
      if (res?.user) {
        localStorage.setItem('user', JSON.stringify(res.user));
      }

      window.dispatchEvent(new Event('auth-updated'));
      window.dispatchEvent(new Event('cart-updated'));

      if (res?.user?.role === 'admin') {
        router.push('/admin/dashboard');
      } else {
        router.push('/public');
      }
    } catch (err) {
      const firstFieldError = err?.errors ? Object.values(err.errors).flat()[0] : null;
      if (firstFieldError) {
        setError(firstFieldError);
      } else if (err.message === 'Invalid credentials') {
        setError('Email atau password salah.');
      } else {
        setError(err.message || 'Gagal masuk ke akun.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gading text-plum flex flex-col lg:flex-row font-body">
        
        {/* BAGIAN KIRI: Hero / Gambar Banner */}
        <div 
          className="relative lg:w-1/2 min-h-87.5 lg:min-h-screen bg-cover bg-center flex items-center p-8 sm:p-12 md:p-16 overflow-hidden" 
          style={{ backgroundImage: "url('/aset/dokumentasi1.webp')" }}
        >
            {/* Dark Purple Overlay (Visual Filter sesuai sampel) */}
            <div className="absolute inset-0 bg-plum/85 backdrop-brightness-75 mix-blend-multiply"></div>
            <div className="absolute inset-0 bg-linear-to-t from-plum via-plum/70 to-transparent"></div>

            {/* Content overlay */}
            <div className="relative z-10 max-w-lg text-white">
                {/* Subtitle / Tagline Atas */}
                <p className="text-jingga font-semibold text-xs sm:text-sm tracking-widest uppercase mb-3">
                    Selamat Datang Kembali
                </p>
                
                {/* Main Serif Title */}
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight tracking-wide text-white">
                    Bersama tumbuh,<br className="hidden sm:inline"/> berani berprestasi.
                </h1>
            </div>
        </div>

        {/* BAGIAN KANAN: Form Login */}
        <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-20 bg-white">
            <div className="w-full max-w-md space-y-6">
                
                {/* Header Form */}
                <div>
                    <span className="text-magenta text-xs font-semibold tracking-widest uppercase block mb-1">
                        LOGIN
                    </span>
                    <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-plum tracking-tight">
                        Login Ke Akun
                    </h2>
                </div>

                {error && (
                  <div className="min-h-12 px-3.5 py-2.5 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
                    {error}
                  </div>
                )}

                {/* Form Input */}
                <form onSubmit={handleSubmit} className="space-y-5 pt-2">
                    
                    {/* Field Email */}
                    <div className="space-y-2">
                        <label htmlFor="email" className="block text-xs font-semibold text-muted uppercase tracking-wider">
                            Email
                        </label>
                        <input 
                            type="email" 
                            id="email" 
                            name="email"
                            placeholder="Masukkan Alamat Email..." 
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="min-h-12 w-full px-4 py-3 rounded-none border border-garis text-sm text-plum placeholder:text-muted focus:border-jingga focus:bg-white transition duration-200"
                        />
                    </div>

                    {/* Field Kata Sandi */}
                    <div className="space-y-2">
                        <label htmlFor="password" className="block text-xs font-semibold text-muted uppercase tracking-wider">
                            Kata Sandi
                        </label>
                        <div className="relative">
                            <input 
                                type={showPassword ? 'text' : 'password'} 
                                id="password" 
                                name="password"
                                placeholder="Masukkan Kata Sandi..." 
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="min-h-12 w-full pl-4 pr-11 py-3 rounded-none border border-garis text-sm text-plum placeholder:text-muted focus:border-jingga focus:bg-white transition duration-200"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                className="absolute inset-y-0 right-0 px-3.5 flex items-center text-muted hover:text-plum cursor-pointer"
                            >
                                <EyeToggleIcon visible={showPassword} />
                            </button>
                        </div>
                    </div>

                    {/* Tombol Masuk */}
                    <div className="pt-2">
                        <button 
                            type="submit" 
                            disabled={loading}
                            className="inline-flex items-center justify-center w-full py-3.5 px-4 bg-plum hover:bg-magenta hover:shadow-lg text-white font-semibold text-xs rounded-none transition duration-200 active:scale-[0.99] tracking-wider uppercase cursor-pointer disabled:opacity-50 min-h-12"
                        >
                            {loading ? 'MEMPROSES...' : 'MASUK'}
                        </button>
                    </div>
                </form>

                {/* Footer Link (Daftar & Lupa Password) */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs sm:text-sm text-muted pt-4 gap-2 border-t border-garis">
                    <p className="text-muted text-xs">
                        Belum punya akun?{' '}
                        <Link href="/auth/register" className="text-magenta font-semibold hover:underline transition">
                            Daftar Sekarang
                        </Link>
                    </p>
                    <Link
                        href="/auth/forgot-password"
                        className="text-muted hover:text-magenta hover:underline transition text-xs font-semibold"
                    >
                        Lupa password?
                    </Link>
                </div>

            </div>
        </div>

    </div>
  );
}