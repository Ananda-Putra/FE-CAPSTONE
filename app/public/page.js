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
  { label: 'Mulai Dari', value: '2022' },
  { label: 'Ada Lebih Dari', value: '17 Prestasi' },
  { label: 'Tersebar Di', value: '102 Rayon' },
  { label: 'Peserta', value: '28.910+' },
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
    <div className="min-h-screen bg-[#FBF9FC] text-[#1D1135]">
      {/* 1. HERO SECTION (IDENTIK UNTUK GUEST & USER LOGIN) */}
      <section className="bg-[#EDE4F2] border-b border-[#E3D6EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold tracking-[0.18em] text-[#9C1C4E] uppercase mb-5">
              YAYASAN INTAN MUTIA
            </p>
            <h1 className="font-serif-custom text-5xl sm:text-6xl lg:text-[64px] font-bold text-[#1D1135] leading-[1.06] tracking-[-0.02em] mb-6">
              Bersama
              <br />
              tumbuh, berani
              <br />
              berprestasi.
            </h1>
            <p className="text-[13px] sm:text-sm text-[#6E687A] leading-[1.75] max-w-122.5 mb-9">
              Mewujudkan generasi emas Indonesia yang unggul, berkarakter, dan berdaya saing
              global melalui ajang kompetisi sains dan seni berstandar nasional.
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                href="/public/event"
                className="px-7 py-4 bg-[#1D1135] text-white text-[11px] font-bold uppercase tracking-[0.15em] hover:bg-[#2F1D52] transition-colors"
              >
                LIHAT EVENT BERLANGSUNG
              </Link>
              <Link
                href="/public/tentang-kami"
                className="px-7 py-4 border border-[#1D1135]/40 text-[#1D1135] text-[11px] font-bold uppercase tracking-[0.15em] hover:bg-white transition-colors"
              >
                TENTANG KAMI
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EVENT SECTION (GET /events) */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[11px] font-bold tracking-[0.18em] text-[#9C1C4E] uppercase block mb-1.5">
              EVENT
            </span>
            <h2 className="font-serif-custom text-3xl sm:text-[34px] font-bold text-[#1D1135] tracking-[-0.015em]">
              Event Intan Mutia
            </h2>
          </div>
          <Link
            href="/public/event"
            className="text-[11px] font-bold tracking-[0.14em] text-[#6E687A] hover:text-[#9C1C4E] uppercase transition-colors"
          >
            LIHAT SEMUA &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="border border-[#E5DFEA] bg-white p-6 h-80 animate-pulse"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="border border-[#E5DFEA] bg-white p-10 text-center text-xs text-[#6E687A]">
            Belum ada event yang dipublikasikan saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.map((ev) => (
              <article
                key={ev.id}
                className="border border-[#E5DFEA] bg-white flex flex-col justify-between group hover:border-[#1D1135]/40 transition-colors"
              >
                <div>
                  <div className="h-48 w-full bg-[#F5F0F8] border-b border-[#E5DFEA] flex items-center justify-center overflow-hidden">
                    {ev.poster_url ? (
                      <img
                        src={ev.poster_url}
                        alt={ev.judul}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <span className="px-6 text-center font-serif-custom font-bold text-lg text-[#1D1135] line-clamp-2">
                        {ev.judul}
                      </span>
                    )}
                  </div>

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#9C1C4E]">
                        {ev.bisa_daftar ? 'PENDAFTARAN DIBUKA' : 'DITUTUP'}
                      </span>
                      <span className="text-[11px] font-medium text-[#8A8296]">
                        {formatTanggal(ev.tanggal_event)}
                      </span>
                    </div>

                    <h3 className="text-[14px] font-bold text-[#1D1135] tracking-[0.02em] uppercase leading-snug mb-2.5 line-clamp-2">
                      {ev.judul}
                    </h3>

                    {ev.deskripsi && (
                      <p className="text-xs text-[#6E687A] leading-[1.7] line-clamp-3">
                        {ev.deskripsi}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-[#EEE8F2] flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-semibold tracking-[0.12em] text-[#8A8296] uppercase block">
                      Biaya
                    </span>
                    <span className="text-xs font-bold text-[#9C1C4E]">
                      {formatRupiah(ev.harga, true)}
                    </span>
                  </div>
                  <Link
                    href={`/public/event/${ev.slug}`}
                    className="px-5 py-2.5 bg-[#1D1135] text-white text-[10px] font-bold uppercase tracking-[0.15em] hover:bg-[#2F1D52] transition-colors"
                  >
                    {ev.bisa_daftar ? 'DAFTAR' : 'DETAIL'}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3. TOKO SECTION (GET /books) */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-[#EAE3F0]">
        <div className="flex items-end justify-between gap-4 mb-9">
          <div>
            <span className="text-[11px] font-bold tracking-[0.18em] text-[#9C1C4E] uppercase block mb-1.5">
              BUKU
            </span>
            <h2 className="font-serif-custom text-3xl sm:text-[34px] font-bold text-[#1D1135] tracking-[-0.015em]">
              Koleksi Pilihan
            </h2>
          </div>
          <Link
            href="/public/buku"
            className="text-[11px] font-bold tracking-[0.14em] text-[#6E687A] hover:text-[#9C1C4E] uppercase transition-colors"
          >
            LIHAT BUKU &rarr;
          </Link>
        </div>

        {cartNotice.text && (
          <div
            className={`mb-7 px-5 py-3.5 text-xs font-semibold flex items-center justify-between border ${
              cartNotice.type === 'success'
                ? 'bg-white border-[#1D1135] text-[#1D1135]'
                : 'bg-red-50 border-red-300 text-red-700'
            }`}
          >
            <span>{cartNotice.text}</span>
            {cartNotice.type === 'success' && (
              <Link
                href="/public/keranjang"
                className="text-[11px] font-bold tracking-[0.12em] text-[#9C1C4E] uppercase ml-4 hover:underline"
              >
                BUKA KERANJANG &rarr;
              </Link>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white border border-[#E5DFEA] p-4 h-96 animate-pulse"
              />
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="border border-[#E5DFEA] bg-white p-10 text-center text-xs text-[#6E687A]">
            Belum ada koleksi buku yang tersedia saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {books.map((book) => {
              const outOfStock = Number(book.stok || 0) <= 0;
              return (
                <article
                  key={book.id}
                  className="bg-white border border-[#E5DFEA] p-4 flex flex-col justify-between group hover:border-[#1D1135]/40 transition-colors"
                >
                  <div>
                    <Link
                      href={`/public/buku/${book.slug}`}
                      className="aspect-3/4 w-full flex items-center justify-center mb-4 bg-[#F7F4FA] p-4 overflow-hidden"
                    >
                      {book.cover_url ? (
                        <img
                          src={book.cover_url}
                          alt={book.judul}
                          className="h-full w-auto object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-36 h-48 bg-[#EDE4F2] border border-[#DDD0E6] flex items-center justify-center p-4 text-center">
                          <span className="font-serif-custom text-xs font-bold text-[#1D1135] line-clamp-4">
                            {book.judul}
                          </span>
                        </div>
                      )}
                    </Link>

                    <span className="inline-block bg-[#1D1135] text-white text-[10px] font-bold tracking-[0.14em] px-2.5 py-1 uppercase">
                      {book.kategori || book.mapel || 'BUKU'}
                    </span>

                    <Link href={`/public/buku/${book.slug}`}>
                      <h3 className="text-[13px] font-bold text-[#1D1135] hover:text-[#9C1C4E] mt-3 mb-1.5 leading-snug line-clamp-2 transition-colors">
                        {book.judul}
                      </h3>
                    </Link>

                    <div className="flex items-center justify-between mb-4">
                      <p className="text-[13px] font-bold text-[#9C1C4E]">
                        {formatRupiah(book.harga)}
                      </p>
                      <span className="text-[10px] font-medium text-[#8A8296]">
                        {outOfStock ? 'Stok Habis' : `Stok: ${book.stok}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Link
                      href={`/public/buku/${book.slug}`}
                      className="flex-1 py-2.5 border border-[#D8D0E0] text-[10px] font-bold tracking-[0.14em] text-[#1D1135] hover:bg-[#F7F4FA] text-center uppercase transition-colors"
                    >
                      BELI BUKU
                    </Link>
                    <button
                      type="button"
                      disabled={outOfStock || addingBookId === book.id}
                      onClick={() => handleQuickAddToCart(book)}
                      title={outOfStock ? 'Stok habis' : 'Tambah ke keranjang'}
                      className="w-10 flex items-center justify-center bg-[#1D1135] hover:bg-[#2F1D52] disabled:opacity-40 text-white cursor-pointer transition-colors"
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
      </section>

      {/* 4. DOKUMENTASI / NOMINASI SECTION (GET /galleries) */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-[#EAE3F0]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[11px] font-bold tracking-[0.18em] text-[#9C1C4E] uppercase block mb-1.5">
              INFORMASI JUARA
            </span>
            <h2 className="font-serif-custom text-3xl sm:text-[34px] font-bold text-[#1D1135] tracking-[-0.015em]">
              Nominasi
            </h2>
          </div>
          <Link
            href="/public/nominasi"
            className="text-[11px] font-bold tracking-[0.14em] text-[#6E687A] hover:text-[#9C1C4E] uppercase transition-colors"
          >
            LIHAT NOMINASI &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-[#EFE9F4] h-64 animate-pulse" />
            ))}
          </div>
        ) : galleries.length === 0 ? (
          <div className="border border-[#E5DFEA] bg-white p-10 text-center text-xs text-[#6E687A]">
            Belum ada dokumentasi kegiatan yang dipublikasikan saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {galleries.map((item) => (
              <div key={item.id} className="border border-[#E5DFEA] bg-white overflow-hidden group">
                <div className="aspect-16/10 overflow-hidden bg-[#EDE4F2] flex items-center justify-center">
                  {item.gambar_url ? (
                    <img
                      src={item.gambar_url}
                      alt={item.judul}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <span className="font-serif-custom text-sm font-bold text-[#1D1135] px-4 text-center">
                      {item.judul}
                    </span>
                  )}
                </div>
                <div className="bg-[#1D1135] text-white text-center py-3.5 px-4 text-[11px] font-bold tracking-[0.15em] uppercase truncate">
                  {item.judul}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. FASILITAS LAYANAN */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-[#EAE3F0] text-center">
        <h2 className="font-serif-custom text-3xl sm:text-[38px] font-bold text-[#1D1135] tracking-[-0.015em] mb-3">
          Fasilitas Layanan
        </h2>
        <p className="text-[13px] text-[#6E687A] max-w-xl mx-auto leading-[1.7] mb-12">
          Yayasan Intan Mutia menyediakan berbagai fitur yang mendukung &amp; memberikan pengalaman
          terbaik bagi peserta kompetisi.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FACILITIES.map((item) => (
            <div
              key={item.title}
              className="px-6 py-8 border border-[#E5DFEA] bg-white text-center"
            >
              <div className="w-10 h-10 mx-auto mb-4 text-[#2B174E] flex items-center justify-center">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.4"
                    d={item.icon}
                  />
                </svg>
              </div>
              <h3 className="font-bold text-[13px] text-[#1D1135] mb-1.5">{item.title}</h3>
              <p className="text-xs text-[#6E687A] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. BANNER PROMOSI OLIMPIADE DENGAN MASKOT */}
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#F3ECF7] border border-[#E4D7EC] px-8 py-12 sm:px-14 sm:py-14 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="w-full md:w-1/4 flex justify-center">
            <img
              src="/Aset/maskot1.png"
              alt="Maskot Perempuan"
              className="h-52 sm:h-64 w-auto object-contain"
            />
          </div>

          <div className="w-full md:w-2/4 text-center">
            <span className="text-[10px] font-bold text-[#6E687A] uppercase tracking-[0.22em] block mb-2.5">
              PENDAFTARAN TELAH DIBUKA
            </span>
            <h2 className="text-4xl sm:text-5xl font-extrabold text-[#1D1135] tracking-[0.06em] leading-none mb-2">
              OLIMPIADE
            </h2>
            <p className="text-[11px] font-bold text-[#9C1C4E] tracking-[0.24em] uppercase mb-5">
              YAYASAN INTAN MUTIA
            </p>
            <p className="text-xs text-[#6E687A] leading-[1.7] max-w-sm mx-auto mb-7">
              Segera daftarkan dirimu dan raih kesempatan emas menjuarai kompetisi bergengsi tingkat
              nasional.
            </p>
            <Link
              href={isLoggedIn ? '/public/event' : '/auth/login'}
              className="inline-block px-8 py-3.5 bg-[#1D1135] text-white text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-[#2F1D52] transition-colors"
            >
              {isLoggedIn ? 'DAFTAR EVENT SEKARANG' : 'MASUK ATAU DAFTAR'}
            </Link>
          </div>

          <div className="w-full md:w-1/4 flex justify-center">
            <img
              src="/Aset/maskot2.png"
              alt="Maskot Laki-Laki"
              className="h-52 sm:h-64 w-auto object-contain"
            />
          </div>
        </div>
      </section>

      {/* 7. TENTANG KAMI & STATISTIK */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="font-serif-custom text-3xl sm:text-[38px] font-bold text-[#1D1135] tracking-[-0.015em] mb-3">
            Tentang Kami
          </h2>
          <p className="text-[13px] text-[#6E687A] max-w-xl mx-auto leading-[1.7]">
            Yayasan Intan Mutia berkomitmen menyelenggarakan olimpiade dan edukasi berkualitas
            tinggi bagi pelajar Indonesia.
          </p>
        </div>

        <div className="bg-[#EDE4F2] border border-[#E2D5EA] p-9 sm:p-14 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-xl">
            <span className="text-[#9C1C4E] font-bold text-[11px] uppercase tracking-[0.18em] block mb-3">
              TENTANG KAMI
            </span>
            <h3 className="font-serif-custom text-3xl sm:text-[38px] font-bold text-[#1D1135] leading-[1.12] tracking-[-0.015em] mb-4">
              Bersama tumbuh, berani berprestasi.
            </h3>
            <p className="text-[13px] text-[#6E687A] leading-[1.75]">
              Kami mendampingi setiap langkah putra-putri bangsa untuk menemukan potensi terbaik
              mereka melintasi berbagai cabang perlombaan nasional.
            </p>
          </div>
          <Link
            href="/public/tentang-kami"
            className="px-7 py-3.5 border border-[#1D1135]/40 text-[11px] font-bold text-[#1D1135] uppercase tracking-[0.15em] hover:bg-white transition-colors shrink-0 text-center"
          >
            SELENGKAPNYA
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-[#E5DFEA] px-5 py-7 text-center"
            >
              <span className="text-[10px] font-semibold tracking-[0.15em] text-[#8A8296] block uppercase mb-2">
                {stat.label}
              </span>
              <span className="font-serif-custom text-2xl sm:text-[30px] font-bold text-[#1D1135] leading-tight">
                {stat.value}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}