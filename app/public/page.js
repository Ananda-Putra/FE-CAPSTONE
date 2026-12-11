'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function formatRupiah(val, freeLabel = false) {
  const num = Number(val || 0);
  if (freeLabel && num === 0) return 'Gratis';
  return `Rp ${num.toLocaleString('id-ID')}`;
}

function formatTanggal(val) {
  if (!val) return '-';
  return new Date(val).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const FACILITIES = [
  {
    title: 'Materi Terstandar',
    desc: 'Soal-soal berkualitas tinggi disusun oleh tim ahli.',
    icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
  },
  {
    title: 'Sertifikat Resmi',
    desc: 'Sertifikat nasional ber-QR Code untuk verifikasi.',
    icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    title: 'Hasil Cepat',
    desc: 'Pengumuman pemenang transparan dan real-time.',
    icon: 'M13 10V3L4 14h7v7l9-11h-7z',
  },
  {
    title: 'Komunitas Pembelajar',
    desc: 'Wadah jaringan antar pelajar berprestasi se-Indonesia.',
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  },
  {
    title: 'Medali & Trophy',
    desc: 'Penghargaan eksklusif untuk para juara terbaik.',
    icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
  },
  {
    title: 'Beasiswa Prestasi',
    desc: 'Dukungan dana pendidikan bagi peserta berprestasi.',
    icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    title: 'Webinar Pembekalan',
    desc: 'Sesi bimbingan intensif bersama pengajar berpengalaman.',
    icon: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z',
  },
  {
    title: 'Bantuan 24/7',
    desc: 'Tim Customer Support yang siap membantu kapan saja.',
    icon: 'M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
];

const STATS = [
  { label: 'Tahun berdiri', value: '2022' },
  { label: 'Telah dilaksanakan di', value: '17 Provinsi' },
  { label: 'Telah dilaksanakan di', value: '112 Rayon' },
  { label: 'Total Peserta', value: '29.953+' },
];

export default function PublicLandingPage() {
  const router = useRouter();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [events, setEvents] = useState([]);
  const [books, setBooks] = useState([]);
  const [galleries, setGalleries] = useState([]);
  const [loading, setLoading] = useState(true);

  const [addingBookId, setAddingBookId] = useState(null);
  const [cartNotice, setCartNotice] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    setIsLoggedIn(Boolean(token));

    async function loadLandingData() {
      setLoading(true);
      try {
        const [evRes, bookRes, galRes] = await Promise.all([
          apiFetch('/events').catch(() => null),
          apiFetch('/books').catch(() => null),
          apiFetch('/galleries').catch(() => null),
        ]);

        if (!active) return;

        const evList = evRes?.data || evRes?.events || (Array.isArray(evRes) ? evRes : []);
        const bookList = bookRes?.data || bookRes?.books || (Array.isArray(bookRes) ? bookRes : []);
        const galList = Array.isArray(galRes) ? galRes : galRes?.data || [];

        setEvents(evList.slice(0, 3));
        setBooks(bookList.slice(0, 4));
        setGalleries(galList.slice(0, 3));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadLandingData();

    return () => {
      active = false;
    };
  }, []);

  async function handleQuickAddToCart(book) {
    if (!book || Number(book.stok) <= 0) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setAddingBookId(book.id);
    setCartNotice({ type: '', text: '' });

    try {
      await apiFetch('/cart', {
        method: 'POST',
        body: JSON.stringify({ book_id: book.id, qty: 1 }),
      });
      window.dispatchEvent(new Event('cart-updated'));
      setCartNotice({
        type: 'success',
        text: `"${book.judul}" berhasil ditambahkan ke keranjang.`,
      });
    } catch (err) {
      setCartNotice({
        type: 'error',
        text: err.message || 'Gagal menambahkan buku ke keranjang.',
      });
    } finally {
      setAddingBookId(null);
    }
  }

  return (
    <div className="min-h-screen bg-gading text-plum">
      {/* 1. HERO SECTION (IDENTIK UNTUK GUEST & USER LOGIN) */}
      <section className="bg-gading border-b border-garis">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-magenta uppercase mb-5">
              YAYASAN INTAN MUTIA
            </p>
            <h1 className="font-serif-custom text-5xl sm:text-6xl lg:text-[64px] font-semibold text-plum leading-[1.06] tracking-[-0.02em] mb-6">
              Bersama
              <br />
              tumbuh, berani
              <br />
              berprestasi.
            </h1>
            <p className="text-[13px] sm:text-sm text-muted leading-[1.75] max-w-122.5 mb-9">
              Mewujudkan generasi emas Indonesia yang unggul, berkarakter, dan berdaya saing
              global melalui ajang kompetisi sains dan seni berstandar nasional.
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                href="/public/event"
                className="inline-flex items-center justify-center px-7 py-4 bg-plum text-white text-[11px] font-semibold uppercase tracking-[0.15em] hover:bg-magenta transition-colors min-h-12"
              >
                LIHAT EVENT BERLANGSUNG
              </Link>
              <Link
                href="/public/tentang-kami"
                className="inline-flex items-center justify-center px-7 py-4 border border-plum/40 text-plum text-[11px] font-semibold uppercase tracking-[0.15em] hover:bg-white transition-colors min-h-12"
              >
                TENTANG KAMI
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EVENT SECTION (GET /events) */}
      <section className="bg-white">
        <div className="py-24 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.18em] text-magenta uppercase block mb-1.5">
                EVENT
              </span>
              <h2 className="font-serif-custom text-3xl sm:text-[34px] font-semibold text-plum tracking-[-0.015em]">
                Event Intan Mutia
              </h2>
            </div>
            <Link
              href="/public/event"
              className="text-[11px] font-semibold tracking-[0.14em] text-muted hover:text-magenta uppercase transition-colors"
            >
              LIHAT SEMUA &rarr;
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="border border-garis bg-white p-6 h-80 animate-pulse"
                />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="border border-garis bg-white p-10 text-center text-xs text-muted">
              Belum ada event yang dipublikasikan saat ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {events.map((ev) => {
                const eventHref = `/public/event/${ev.slug || ev.id}`;
                return (
                  <article
                    key={ev.id}
                    className="border border-garis bg-white flex flex-col justify-between group hover:border-plum/40 transition-colors"
                  >
                    <div>
                      <Link
                        href={eventHref}
                        className="h-48 w-full bg-gading border-b border-garis flex items-center justify-center overflow-hidden"
                      >
                        {ev.poster_url ? (
                          <img
                            src={ev.poster_url}
                            alt={ev.judul}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <span className="px-6 text-center font-serif-custom font-semibold text-lg text-plum line-clamp-2">
                            {ev.judul}
                          </span>
                        )}
                      </Link>

                      <div className="p-7">
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-magenta">
                            {ev.bisa_daftar ? 'PENDAFTARAN DIBUKA' : 'DITUTUP'}
                          </span>
                          <span className="text-[11px] font-semibold text-muted">
                            {formatTanggal(ev.tanggal_event)}
                          </span>
                        </div>

                        <Link href={eventHref}>
                          <h3 className="font-serif-custom text-[18px] font-semibold text-plum hover:text-magenta leading-[1.3] mb-2.5 line-clamp-2 transition-colors">
                            {ev.judul}
                          </h3>
                        </Link>

                        {ev.deskripsi && (
                          <p className="text-xs text-muted leading-[1.7] line-clamp-3">
                            {ev.deskripsi}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-7 py-4 border-t border-garis flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-semibold tracking-[0.12em] text-muted uppercase block">
                          Biaya
                        </span>
                        <span className="text-xs font-semibold text-magenta">
                          {formatRupiah(ev.harga, true)}
                        </span>
                      </div>
                      <Link
                        href={eventHref}
                        className="inline-flex items-center justify-center px-5 py-2.5 bg-plum text-white text-[10px] font-semibold uppercase tracking-[0.15em] hover:bg-magenta transition-colors min-h-12"
                      >
                        {ev.bisa_daftar ? 'DAFTAR' : 'DETAIL'}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. TOKO SECTION (GET /books) */}
      <section className="bg-white border-t border-garis">
        <div className="py-24 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-9">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.18em] text-magenta uppercase block mb-1.5">
                BUKU
              </span>
              <h2 className="font-serif-custom text-3xl sm:text-[34px] font-semibold text-plum tracking-[-0.015em]">
                Koleksi Pilihan
              </h2>
            </div>
            <Link
              href="/public/buku"
              className="text-[11px] font-semibold tracking-[0.14em] text-muted hover:text-magenta uppercase transition-colors"
            >
              LIHAT BUKU &rarr;
            </Link>
          </div>

          {cartNotice.text && (
            <div
              className={`mb-7 px-5 py-3.5 text-xs font-semibold flex items-center justify-between border ${
                cartNotice.type === 'success'
                  ? 'bg-white border-plum text-plum'
                  : 'bg-error/10 border-error text-error'
              }`}
            >
              <span>{cartNotice.text}</span>
              {cartNotice.type === 'success' && (
                <Link
                  href="/public/keranjang"
                  className="text-[11px] font-semibold tracking-[0.12em] text-magenta uppercase ml-4 hover:underline"
                >
                  BUKA KERANJANG &rarr;
                </Link>
              )}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-garis p-4 h-96 animate-pulse"
                />
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="border border-garis bg-white p-10 text-center text-xs text-muted">
              Belum ada koleksi buku yang tersedia saat ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
              {books.map((book) => {
                const outOfStock = Number(book.stok || 0) <= 0;
                return (
                  <article
                    key={book.id}
                    className="bg-white border border-garis p-7 flex flex-col justify-between group hover:border-plum/40 transition-colors"
                  >
                    <div>
                      <Link
                        href={`/public/buku/${book.slug}`}
                        className="aspect-3/4 w-full flex items-center justify-center mb-4 bg-gading border border-garis overflow-hidden"
                      >
                        {book.cover_url ? (
                          <img
                            src={book.cover_url}
                            alt={book.judul}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gading flex items-center justify-center p-4 text-center">
                            <span className="font-serif-custom text-xs font-semibold text-plum line-clamp-4">
                              {book.judul}
                            </span>
                          </div>
                        )}
                      </Link>

                      <span className="inline-block bg-plum text-white text-[10px] font-semibold tracking-[0.14em] px-2.5 py-1 uppercase">
                        {book.kategori || book.mapel || 'BUKU'}
                      </span>

                      <Link href={`/public/buku/${book.slug}`}>
                        <h3 className="font-serif-custom text-[16px] font-semibold text-plum hover:text-magenta mt-3 mb-1.5 leading-[1.3] line-clamp-2 transition-colors">
                          {book.judul}
                        </h3>
                      </Link>

                      <div className="flex items-center justify-between mb-4">
                        <p className="text-[13px] font-semibold text-magenta">
                          {formatRupiah(book.harga)}
                        </p>
                        <span className="text-[10px] font-semibold text-muted">
                          {outOfStock ? 'Stok Habis' : `Stok: ${book.stok}`}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Link
                        href={`/public/buku/${book.slug}`}
                        className="inline-flex items-center justify-center flex-1 py-2.5 border border-garis text-[10px] font-semibold tracking-[0.14em] text-plum hover:bg-gading text-center uppercase transition-colors min-h-12"
                      >
                        BELI BUKU
                      </Link>
                      <button
                        type="button"
                        disabled={outOfStock || addingBookId === book.id}
                        onClick={() => handleQuickAddToCart(book)}
                        title={outOfStock ? 'Stok habis' : 'Tambah ke keranjang'}
                        className="w-12 h-12 shrink-0 flex items-center justify-center bg-plum hover:bg-magenta disabled:opacity-40 text-white cursor-pointer transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.8"
                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                          />
                        </svg>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. DOKUMENTASI / NOMINASI SECTION (GET /galleries) */}
      <section className="bg-white border-t border-garis">
        <div className="py-24 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.18em] text-magenta uppercase block mb-1.5">
                INFORMASI JUARA
              </span>
              <h2 className="font-serif-custom text-3xl sm:text-[34px] font-semibold text-plum tracking-[-0.015em]">
                Nominasi
              </h2>
            </div>
            <Link
              href="/public/nominasi"
              className="text-[11px] font-semibold tracking-[0.14em] text-muted hover:text-magenta uppercase transition-colors"
            >
              LIHAT NOMINASI &rarr;
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-gading h-64 animate-pulse" />
              ))}
            </div>
          ) : galleries.length === 0 ? (
            <div className="border border-garis bg-white p-10 text-center text-xs text-muted">
              Belum ada dokumentasi kegiatan yang dipublikasikan saat ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {galleries.map((item) => (
                <div key={item.id} className="border border-garis bg-white overflow-hidden group">
                  <div className="aspect-16/10 overflow-hidden bg-gading flex items-center justify-center">
                    {item.gambar_url ? (
                      <img
                        src={item.gambar_url}
                        alt={item.judul}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <span className="font-serif-custom text-sm font-semibold text-plum px-4 text-center">
                        {item.judul}
                      </span>
                    )}
                  </div>
                  <div className="bg-plum text-white text-center py-3.5 px-4 font-serif-custom text-[15px] font-semibold truncate">
                    {item.judul}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. FASILITAS LAYANAN */}
      <section className="bg-white border-t border-garis">
        <div className="py-24 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-serif-custom text-3xl sm:text-[38px] font-semibold text-plum tracking-[-0.015em] mb-3">
            Fasilitas Layanan
          </h2>
          <p className="text-[13px] text-muted max-w-xl mx-auto leading-[1.7] mb-12">
            Yayasan Intan Mutia menyediakan berbagai fitur yang mendukung &amp; memberikan pengalaman
            terbaik bagi peserta kompetisi.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FACILITIES.map((item) => (
              <div
                key={item.title}
                className="px-7 py-8 border border-garis bg-white text-center"
              >
                <div className="w-10 h-10 mx-auto mb-4 text-plum flex items-center justify-center">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.4"
                      d={item.icon}
                    />
                  </svg>
                </div>
                <h3 className="font-semibold text-[13px] text-plum mb-1.5">{item.title}</h3>
                <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. BANNER PROMOSI OLIMPIADE DENGAN MASKOT */}
      <section className="bg-white">
        <div className="py-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-garis px-8 py-12 sm:px-14 sm:py-14 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="w-full md:w-1/4 flex justify-center">
              <img
                src="/aset/maskot-cewe.png"
                alt="Maskot Perempuan"
                className="h-52 sm:h-64 w-auto object-contain"
              />
            </div>

            <div className="w-full md:w-2/4 text-center">
              <span className="text-[10px] font-semibold text-muted uppercase tracking-[0.22em] block mb-2.5">
                PENDAFTARAN TELAH DIBUKA
              </span>
              <h2 className="text-4xl sm:text-5xl font-semibold text-plum tracking-[0.06em] leading-none mb-2">
                OLIMPIADE
              </h2>
              <p className="text-[11px] font-semibold text-magenta tracking-[0.24em] uppercase mb-5">
                YAYASAN INTAN MUTIA
              </p>
              <p className="text-xs text-muted leading-[1.7] max-w-sm mx-auto mb-7">
                Segera daftarkan dirimu dan raih kesempatan emas menjuarai kompetisi bergengsi tingkat
                nasional.
              </p>
              <Link
                href={isLoggedIn ? '/public/event' : '/auth/login'}
                className="inline-flex items-center justify-center px-8 py-3.5 bg-plum text-white text-[11px] font-semibold uppercase tracking-[0.16em] hover:bg-magenta transition-colors min-h-12"
              >
                {isLoggedIn ? 'DAFTAR EVENT SEKARANG' : 'MASUK ATAU DAFTAR'}
              </Link>
            </div>

            <div className="w-full md:w-1/4 flex justify-center">
              <img
                src="/aset/maskot-cowo.png"
                alt="Maskot Laki-Laki"
                className="h-52 sm:h-64 w-auto object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 7. TENTANG KAMI & STATISTIK */}
      <section className="bg-white border-t border-garis">
        {/* Judul Section */}
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center">
          <h2 className="font-serif-custom text-[22px] sm:text-[26px] font-semibold text-plum tracking-[-0.01em] mb-3">
            Tentang Kami
          </h2>
          <div className="w-52 h-px bg-plum mx-auto mb-4" />
          <p className="text-[12px] text-muted leading-[1.7] max-w-[1060px] mx-auto">
            Mengenal lebih dekat{' '}
            <span className="font-semibold text-plum">YAYASAN INTAN MUTIA</span> sebagai wadah
            pendidikan dan kompetisi untuk mendukung potensi serta prestasi generasi muda Indonesia.
          </p>
        </div>

        {/* Blok Pink */}
        <div className="bg-magenta/10">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex items-start justify-between gap-6 mb-3">
              <span className="font-serif-custom italic text-magenta text-[18px] leading-none">
                Tentang Kami
              </span>
              <Link
                href="/public/tentang-kami"
                className="hidden md:inline-flex items-center justify-center shrink-0 min-h-12 px-7 border border-plum text-[11px] font-semibold uppercase tracking-[0.16em] text-plum hover:bg-plum hover:text-white transition-colors"
              >
                Selengkapnya
              </Link>
            </div>
            <h3 className="font-serif-custom text-[32px] sm:text-[44px] lg:text-[48px] font-semibold text-plum leading-[1.08] tracking-[-0.01em] mb-5 max-w-[470px]">
              Bersama tumbuh, berani berprestasi.
            </h3>
            <p className="text-[14px] text-muted leading-[1.75] max-w-[470px]">
              Kami mendampingi setiap langkah putra-putri bangsa untuk menemukan potensi terbaik
              mereka melintasi berbagai cabang perlombaan nasional.
            </p>
          </div>
        </div>

        {/* Statistik */}
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-7">
            {STATS.map((stat) => (
              <div key={stat.label + stat.value} className="bg-white border border-garis px-7 py-7">
                <span className="text-[12px] text-muted block mb-3">{stat.label}</span>
                <span className="font-serif-custom text-[30px] sm:text-[34px] font-semibold text-magenta leading-none">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}