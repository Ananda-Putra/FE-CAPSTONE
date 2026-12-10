'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/event', label: 'Event' },
  { href: '/admin/peserta', label: 'Peserta' },
  { href: '/admin/nominasi', label: 'Nominasi & Sertifikat' },
  { href: '/admin/buku', label: 'Buku' },
  { href: '/admin/pesanan', label: 'Pesanan' },
  { href: '/admin/transaksi', label: 'Transaksi' },
  { href: '/admin/pengguna', label: 'Pengguna' },
  { href: '/admin/galeri', label: 'Galeri' },
];

function NavList({ pathname = '', onNavigate }) {
  return (
    <nav className="flex flex-col mt-1">
      {NAV_ITEMS.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-6 py-2.5 font-body text-sm font-semibold border-l-[3px] ${
              active ? 'bg-sidebarActive text-purpleDark border-orange' : 'text-textGray border-transparent'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarNav({ onNavigate }) {
  const pathname = usePathname();
  return <NavList pathname={pathname} onNavigate={onNavigate} />;
}

export default function AdminLayout({ children }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      router.replace('/auth/login');
      return;
    }

    apiFetch('/me')
      .then((res) => {
        const user = res?.user || res;
        if (user?.role !== 'admin') {
          router.replace('/public');
          return;
        }
        localStorage.setItem('user', JSON.stringify(user));
        setAuthorized(true);
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.replace('/auth/login');
      });
  }, [router]);

  // Kunci scroll halaman saat drawer sidebar terbuka di layar kecil
  useEffect(() => {
    if (!sidebarOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sidebarOpen]);

  // Tutup drawer otomatis saat layar melebar ke desktop / tekan Escape
  useEffect(() => {
    function handleResize() {
      if (window.innerWidth >= 1024) setSidebarOpen(false);
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setSidebarOpen(false);
    }
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  async function handleAdminLogout() {
    try {
      await apiFetch('/logout', { method: 'POST' });
    } catch {}
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('auth-updated'));
    router.push('/auth/login');
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-textGray">
        Memverifikasi akses admin...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Overlay gelap saat drawer terbuka (mobile) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[85vw] shrink-0 bg-white border-r border-[#eee] py-7 flex flex-col justify-between overflow-y-auto transition-transform duration-300 lg:static lg:z-auto lg:w-55 lg:max-w-none lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="px-6 pb-5 flex items-start justify-between gap-3">
            <div>
              <h1 className="font-serif-custom text-[21px] font-semibold tracking-[0.03em] mb-1">INTAN MUTIA</h1>
              <p className="text-[11px] font-bold tracking-wider text-pink">PANEL ADMIN</p>
            </div>

            {/* Tombol tutup drawer (mobile) */}
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu admin"
              className="lg:hidden -mr-1 -mt-1 inline-flex items-center justify-center w-9 h-9 rounded-[3px] text-textGray hover:bg-[#fafafa] cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <Suspense fallback={<NavList />}>
            <SidebarNav onNavigate={() => setSidebarOpen(false)} />
          </Suspense>
        </div>

        <div className="px-6 pt-6 mt-6 border-t border-[#eee] space-y-2">
          <Link
            href="/public"
            className="block text-xs font-semibold text-textGray hover:text-purpleDark py-1.5"
          >
            Lihat Sisi Publik &rarr;
          </Link>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="w-full text-left text-xs font-bold text-red-600 hover:text-red-700 py-1.5 cursor-pointer"
          >
            Keluar (Logout)
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar khusus layar kecil */}
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between gap-3 bg-white border-b border-[#eee] px-4 py-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Buka menu admin"
            className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-[3px] text-purpleDark hover:bg-[#fafafa] cursor-pointer"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="min-w-0 text-right">
            <h1 className="font-serif-custom text-lg font-semibold tracking-[0.03em] leading-tight truncate">
              INTAN MUTIA
            </h1>
            <p className="text-[10px] font-bold tracking-wider text-pink">PANEL ADMIN</p>
          </div>
        </header>

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-9">{children}</main>
      </div>
    </div>
  );
}
