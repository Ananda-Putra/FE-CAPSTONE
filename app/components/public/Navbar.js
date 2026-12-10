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

// Inisial avatar: huruf pertama kata pertama + huruf pertama kata terakhir
// "John Roland Sabat" -> "JS", "Admin" -> "AD", kosong -> "AK"
function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return 'AK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const dropdownRef = useRef(null);
  const navRef = useRef(null);

  // Geser garis indikator nav ke link yang aktif
  useEffect(() => {
    function measure() {
      const nav = navRef.current;
      if (!nav) return;
      const active = nav.querySelector('[data-active="true"]');
      if (!active) return;
      setIndicator({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
    }

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [pathname]);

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

  // Tutup menu mobile saat tekan Escape atau layar melebar ke desktop
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setDropdownOpen(false);
      }
    }
    function handleResize() {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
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
  const initials = getInitials(displayName);

  function isLinkActive(item) {
    if (item.exact) return pathname === item.href;
    return pathname?.startsWith(item.href);
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-garis">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Kiri: Logo */}
        <Link
          href="/public"
          className="inline-flex items-center gap-2.5 shrink-0 min-h-12"
        >
          <img
            src="/aset/logo-intan-mutia.png"
            alt="Logo Yayasan Intan Mutia"
            className="h-6 sm:h-8 w-auto max-w-[140px] sm:max-w-none object-contain"
          />
        </Link>

        {/* Tengah: Navigasi Desktop */}
        <nav ref={navRef} className="hidden lg:flex items-center gap-5 xl:gap-7 relative">
          {NAV_LINKS.map((item) => {
            const active = isLinkActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={active ? 'true' : 'false'}
                className={`inline-flex items-center justify-center text-[11px] font-semibold tracking-[0.12em] uppercase py-1 border-b-2 border-transparent transition-colors ${
                  active ? 'text-magenta' : 'text-muted hover:text-plum'
                } min-h-12`}
              >
                {item.label}
              </Link>
            );
          })}

          {/* Garis indikator yang menggeser mengikuti menu aktif */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 h-0.5 bg-magenta transition-[left,width,opacity] duration-300 ease-out motion-reduce:transition-none"
            style={{
              left: indicator.left,
              width: indicator.width,
              opacity: indicator.ready ? 1 : 0,
            }}
          />
        </nav>

        {/* Kanan: Keranjang & Dropdown Akun */}
        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          {user ? (
            <>
              <Link
                href="/public/keranjang"
                title="Keranjang Belanja"
                aria-label={cartCount > 0 ? `Keranjang Belanja, ${cartCount} item` : 'Keranjang Belanja'}
                className="relative inline-flex items-center justify-center w-9 sm:w-12 h-12 text-plum hover:text-magenta transition-colors"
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
                  <span className="absolute -top-0.5 -right-1 min-w-4.5 h-4.5 px-1 rounded-full bg-magenta text-white text-[10px] font-semibold flex items-center justify-center leading-none">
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
                  aria-label={`Menu akun ${displayName}`}
                  className="inline-flex items-center gap-1.5 px-1.5 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px] font-semibold tracking-[0.12em] uppercase text-plum hover:text-magenta cursor-pointer transition-colors min-h-12"
                >
                  {/* Mobile: avatar bulat berisi inisial nama */}
                  <span
                    aria-hidden="true"
                    className="sm:hidden inline-flex items-center justify-center w-8 h-8 rounded-full bg-plum text-white text-[11px] font-semibold tracking-normal leading-none shrink-0"
                  >
                    {initials}
                  </span>
                  <span className="hidden sm:inline max-w-35 truncate">{displayName}</span>
                  <svg
                    className={`hidden sm:block w-3.5 h-3.5 transition-transform duration-150 ${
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

                <div
                  aria-hidden={!dropdownOpen}
                  className={`absolute right-0 mt-2 w-48 bg-white border border-garis shadow-md py-1.5 z-50 origin-top-right transition-[opacity,scale,translate,visibility] duration-200 ease-out motion-reduce:transition-none ${
                    dropdownOpen
                      ? 'opacity-100 translate-y-0 scale-100 visible'
                      : 'opacity-0 -translate-y-1 scale-95 invisible pointer-events-none'
                  }`}
                >
                      <Link
                        href="/public/profil"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-semibold tracking-widest uppercase text-plum hover:bg-gading hover:text-magenta transition-colors min-h-12"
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
                          className="flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-semibold tracking-widest uppercase text-plum hover:bg-gading hover:text-magenta transition-colors min-h-12"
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

                    <div className="my-1 border-t border-garis" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-[11px] font-semibold tracking-widest uppercase text-magenta hover:bg-error/10 cursor-pointer transition-colors min-h-12"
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
              </div>
            </>
          ) : (
            <Link
              href="/auth/login"
              className="inline-flex items-center justify-center px-3.5 sm:px-5 py-2.5 bg-plum text-white text-[10px] sm:text-[11px] font-semibold tracking-[0.1em] sm:tracking-[0.14em] uppercase hover:bg-magenta transition-colors min-h-12"
            >
              MASUK
            </Link>
          )}

          {/* Tombol Menu Mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
            className="lg:hidden inline-flex items-center justify-center w-10 sm:w-12 h-12 -mr-1 sm:-mr-2 text-plum cursor-pointer"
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

      {/* Navigasi Mobile (animasi buka/tutup) */}
      <div
        id="mobile-nav"
        aria-hidden={!mobileMenuOpen}
        className={`lg:hidden overflow-hidden bg-white transition-[max-height,opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${
          mobileMenuOpen ? 'max-h-[75vh] opacity-100 visible' : 'max-h-0 opacity-0 invisible'
        }`}
      >
        <div className="border-t border-garis px-4 py-3 space-y-1 max-h-[75vh] overflow-y-auto">
          {NAV_LINKS.map((item) => {
            const active = isLinkActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center py-2 text-[11px] font-semibold tracking-[0.12em] uppercase ${
                  active ? 'text-magenta' : 'text-muted'
                } min-h-12`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}