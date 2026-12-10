'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
          style={{ backgroundImage: "url('/aset/dokumentasi1.webp')" }} /* Simpan image_4.png sebagai public/aset/dokumentasi1.jpg */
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
                        <input 
                            type="password" 
                            id="password" 
                            name="password"
                            placeholder="Masukkan Kata Sandi..." 
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="min-h-12 w-full px-4 py-3 rounded-none border border-garis text-sm text-plum placeholder:text-muted focus:border-jingga focus:bg-white transition duration-200"
                        />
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
                    <a href="javascript:void(0)" onClick={() => alert('Fitur pemulihan kata sandi sedang dalam pengembangan.')} className="text-muted hover:text-muted transition text-xs font-semibold">
                        Lupa password?
                    </a>
                </div>

            </div>
        </div>

    </div>
  );
}