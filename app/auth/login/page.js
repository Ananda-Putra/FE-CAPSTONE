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
    <div className="min-h-screen bg-white flex flex-col lg:flex-row font-(family-name:--font-jakarta)">
        
        {/* BAGIAN KIRI: Hero / Gambar Banner */}
        <div 
          className="relative lg:w-1/2 min-h-87.5 lg:min-h-screen bg-cover bg-center flex items-center p-8 sm:p-12 md:p-16 overflow-hidden" 
          style={{ backgroundImage: "url('/aset/dokumentasi1.webp')" }} /* Simpan image_4.png sebagai public/aset/dokumentasi1.jpg */
        >
            {/* Dark Purple Overlay (Visual Filter sesuai sampel) */}
            <div className="absolute inset-0 bg-[#291e4a]/85 backdrop-brightness-75 mix-blend-multiply"></div>
            <div className="absolute inset-0 bg-linear-to-t from-[#1b1037] via-[#291e4a]/70 to-transparent"></div>

            {/* Content overlay */}
            <div className="relative z-10 max-w-lg text-white">
                {/* Subtitle / Tagline Atas */}
                <p className="text-[#e69041] font-semibold text-xs sm:text-sm tracking-widest uppercase mb-3">
                    Selamat Datang Kembali
                </p>
                
                {/* Main Serif Title */}
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-wide text-white">
                    Bersama tumbuh,<br className="hidden sm:inline"/> berani berprestasi.
                </h1>
            </div>
        </div>

        {/* BAGIAN KANAN: Form Login */}
        <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-20 bg-white">
            <div className="w-full max-w-md space-y-6">
                
                {/* Header Form */}
                <div>
                    <span className="text-[#cf2e69] text-xs font-bold tracking-widest uppercase block mb-1">
                        LOGIN
                    </span>
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#1a103c] tracking-tight">
                        Login Ke Akun
                    </h2>
                </div>

                {error && (
                  <div className="px-3.5 py-2.5 rounded-md bg-red-50 border border-red-300 text-red-700 text-xs font-semibold">
                    {error}
                  </div>
                )}

                {/* Form Input */}
                <form onSubmit={handleSubmit} className="space-y-5 pt-2">
                    
                    {/* Field Email */}
                    <div className="space-y-2">
                        <label htmlFor="email" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">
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
                            className="w-full px-4 py-3 rounded-md border border-gray-300 text-sm text-gray-800 placeholder-gray-400 focus:border-[#cf2e69] focus:bg-white transition duration-200"
                        />
                    </div>

                    {/* Field Kata Sandi */}
                    <div className="space-y-2">
                        <label htmlFor="password" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">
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
                            className="w-full px-4 py-3 rounded-md border border-gray-300 text-sm text-gray-800 placeholder-gray-400 focus:border-[#cf2e69] focus:bg-white transition duration-200"
                        />
                    </div>

                    {/* Tombol Masuk */}
                    <div className="pt-2">
                        <button 
                            type="submit" 
                            disabled={loading}
                            className="w-full py-3.5 px-4 bg-[#241442] hover:bg-[#1a103c] hover:shadow-lg text-white font-semibold text-xs rounded-md transition duration-200 active:scale-[0.99] tracking-wider uppercase cursor-pointer disabled:opacity-50"
                        >
                            {loading ? 'MEMPROSES...' : 'MASUK'}
                        </button>
                    </div>
                </form>

                {/* Footer Link (Daftar & Lupa Password) */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs sm:text-sm text-gray-600 pt-4 gap-2 border-t border-gray-100">
                    <p className="text-gray-500 text-xs">
                        Belum punya akun?{' '}
                        <Link href="/auth/register" className="text-[#cf2e69] font-bold hover:underline transition">
                            Daftar Sekarang
                        </Link>
                    </p>
                    <a href="javascript:void(0)" onClick={() => alert('Fitur pemulihan kata sandi sedang dalam pengembangan.')} className="text-gray-400 hover:text-gray-600 transition text-xs font-semibold">
                        Lupa password?
                    </a>
                </div>

            </div>
        </div>

    </div>
  );
}