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

function NavList({ pathname = '' }) {
  return (
    <nav className="flex flex-col mt-1">
      {NAV_ITEMS.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-6 py-2.5 font-baloo text-sm font-semibold border-l-[3px] ${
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

function SidebarNav() {
  const pathname = usePathname();
  return <NavList pathname={pathname} />;
}

export default function AdminLayout({ children }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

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
      <aside className="w-55 shrink-0 bg-white border-r border-[#eee] py-7 flex flex-col justify-between">
        <div>
          <div className="px-6 pb-5">
            <h1 className="font-lora text-[21px] font-semibold tracking-[0.03em] mb-1">INTAN MUTIA</h1>
            <p className="text-[11px] font-bold tracking-wider text-pink">PANEL ADMIN</p>
          </div>
          <Suspense fallback={<NavList />}>
            <SidebarNav />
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
      <main className="flex-1 px-8 py-11 min-w-0">{children}</main>
    </div>
  );
}