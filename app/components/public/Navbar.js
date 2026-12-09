'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';

const NAV_LINKS = [
  { label: 'BERANDA', href: '/public', exact: true },
  { label: 'EVENT', href: '/public/event' },
  { label: 'BUKU', href: '/public/buku' },
  { label: 'NOMINASI', href: '/public/nominasi' },
  { label: 'TENTANG KAMI', href: '/public/tentang-kami' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dropdownRef = useRef(null);

  useEffect(() => {
    function syncAuthAndCart() {
      if (typeof window === 'undefined') return;

      const token = localStorage.getItem('token');
      const rawUser = localStorage.getItem('user');

      if (!token) {
        setUser(null);
        setCartCount(0);
        return;
      }

      if (rawUser) {
        try {
          setUser(JSON.parse(rawUser));
        } catch {
          setUser(null);
        }
      }

      apiFetch('/cart')
        .then((res) => {
          const items = Array.isArray(res)
            ? res
            : res?.items || res?.data || [];
          const totalQty = items.reduce(
            (sum, item) => sum + Number(item.qty || item.jumlah || 1),
            0
          );
          setCartCount(totalQty);
        })
        .catch(() => {});
    }

    syncAuthAndCart();

    window.addEventListener('cart-updated', syncAuthAndCart);
    window.addEventListener('storage', syncAuthAndCart);

    return () => {
      window.removeEventListener('cart-updated', syncAuthAndCart);
      window.removeEventListener('storage', syncAuthAndCart);
    };
  }, [pathname]);

  // Tutup dropdown saat pindah halaman
  useEffect(() => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  // Tutup dropdown saat klik di luar area dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleLogout() {
    setDropdownOpen(false);
    try {
      await apiFetch('/logout', { method: 'POST' });
    } catch {
      // Tetap lanjut hapus sesi lokal jika token sudah tidak valid
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.dispatchEvent(new Event('cart-updated'));
      }
      setUser(null);
      setCartCount(0);
      router.push('/public');
      router.refresh();
    }
  }

  const isAdmin = ['admin', 'superadmin', 'super_admin'].includes(
    String(user?.role || '').toLowerCase()
  );

  const displayName = (user?.name || user?.nama || 'AKUN').trim();

  function isLinkActive(item) {
    if (item.exact) return pathname === item.href;
    return pathname?.startsWith(item.href);
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E5DFEA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Kiri: Logo */}
        <Link href="/public" className="inline-flex items-center gap-2.5 shrink-0">
          <img
            src="/Aset/footer1.png"
            alt="Logo Yayasan Intan Mutia"
            className="h-9 w-auto object-contain"
          />
          <div className="leading-tight">
            <span className="block text-[10px] font-extrabold tracking-[0.14em] text-[#9C1C4E] uppercase">
              YAYASAN
            </span>
            <span className="block text-[11px] font-extrabold tracking-[0.14em] text-[#1D1135] uppercase">
              INTAN MUTIA
            </span>
          </div>
        </Link>

        {/* Tengah: Navigasi Desktop */}
        <nav className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const active = isLinkActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[11px] font-bold tracking-[0.12em] uppercase py-1 border-b-2 transition-colors ${
                  active
                    ? 'text-[#9C1C4E] border-[#9C1C4E]'
                    : 'text-[#6E687A] border-transparent hover:text-[#1D1135]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Kanan: Keranjang & Dropdown Akun */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link
                href="/public/keranjang"
                title="Keranjang Belanja"
                className="relative p-1.5 text-[#1D1135] hover:text-[#9C1C4E] transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.7"
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                  />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 min-w-4.5 h-4.5 px-1 rounded-full bg-[#9C1C4E] text-white text-[10px] font-bold flex items-center justify-center leading-none">
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Dropdown Nama Akun */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  aria-expanded={dropdownOpen}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase text-[#1D1135] hover:text-[#9C1C4E] cursor-pointer transition-colors"
                >
                  <span className="max-w-35 truncate">{displayName}</span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      dropdownOpen ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white border border-[#E5DFEA] shadow-md py-1.5 z-50">
                      <Link
                        href="/public/profil"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-bold tracking-widest uppercase text-[#1D1135] hover:bg-[#F7F4FA] hover:text-[#9C1C4E] transition-colors"
                      >
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.8"
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        <span>Profil Saya</span>
                      </Link>

                      {isAdmin && (
                        <Link
                          href="/admin/dashboard"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-bold tracking-widest uppercase text-[#1D1135] hover:bg-[#F7F4FA] hover:text-[#9C1C4E] transition-colors"
                        >
                          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="1.8"
                              d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                            />
                          </svg>
                          <span>Panel Admin</span>
                        </Link>
                      )}

                    <div className="my-1 border-t border-[#EEE8F2]" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-[11px] font-bold tracking-widest uppercase text-[#9C1C4E] hover:bg-red-50 cursor-pointer transition-colors"
                    >
                      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      <span>Keluar</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              href="/auth/login"
              className="px-5 py-2.5 bg-[#1D1135] text-white text-[11px] font-bold tracking-[0.14em] uppercase hover:bg-[#2F1D52] transition-colors"
            >
              MASUK
            </Link>
          )}

          {/* Tombol Menu Mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-1.5 text-[#1D1135]"
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d={mobileMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Navigasi Mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5DFEA] bg-white px-4 py-3 space-y-1">
          {NAV_LINKS.map((item) => {
            const active = isLinkActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block py-2 text-[11px] font-bold tracking-[0.12em] uppercase ${
                  active ? 'text-[#9C1C4E]' : 'text-[#6E687A]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}