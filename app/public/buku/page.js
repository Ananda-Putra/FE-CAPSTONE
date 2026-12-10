'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function formatRupiah(val) {
  return `Rp. ${Number(val || 0).toLocaleString('id-ID')}`;
}

export default function KoleksiBukuPage() {
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      if (searchQuery) params.set('q', searchQuery);

      const res = await apiFetch(`/books?${params.toString()}`);
      const list = Array.isArray(res) ? res : res?.data || [];
      setBooks(list);

      if (!Array.isArray(res) && res?.last_page) {
        setMeta({
          current_page: res.current_page || 1,
          last_page: res.last_page || 1,
          total: res.total ?? list.length,
        });
      } else {
        setMeta({ current_page: 1, last_page: 1, total: list.length });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memuat koleksi buku.' });
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  function handleSearch(e) {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  }

  async function handleQuickAddCart(book) {
    if (Number(book.stok) <= 0) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setFeedback({
        type: 'error',
        text: 'Silakan login terlebih dahulu untuk menambahkan buku ke keranjang.',
      });
      return;
    }

    setAddingId(book.id);
    setFeedback({ type: '', text: '' });

    try {
      await apiFetch('/cart', {
        method: 'POST',
        body: JSON.stringify({ book_id: book.id, qty: 1 }),
      });
      window.dispatchEvent(new Event('cart-updated'));
      setFeedback({
        type: 'success',
        text: `"${book.judul}" berhasil ditambahkan ke keranjang.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal menambahkan ke keranjang.',
      });
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
      {/* Header & Pencarian */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-9">
        <div>
          <span className="font-serif-custom italic text-magenta text-[18px] leading-none block mb-2">
            Buku
          </span>
          <h1 className="font-serif-custom text-[32px] sm:text-[44px] font-semibold text-plum tracking-[-0.01em] leading-[1.08]">
            Koleksi Buku
          </h1>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari judul atau penulis..."
            className="min-h-12 w-full sm:w-64 border border-garis rounded-none px-3.5 py-2 text-xs focus:outline-none focus:border-jingga"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center bg-plum text-white px-4 py-2 rounded-none text-xs font-semibold uppercase tracking-wider hover:bg-magenta cursor-pointer min-h-12"
          >
            Cari
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchQuery('');
                setPage(1);
              }}
              className="inline-flex items-center justify-center border border-garis text-muted px-3 py-2 rounded-none text-xs font-semibold hover:bg-gading cursor-pointer min-h-12"
            >
              Reset
            </button>
          )}
        </form>
      </div>

      {/* Notifikasi */}
      {feedback.text && (
        <div
          className={`min-h-12 mb-6 px-4 py-3 rounded-none text-xs font-semibold flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-sukses/10 border-sukses text-sukses'
              : 'bg-error/10 border-error text-error'
          }`}
        >
          <span>{feedback.text}</span>
          {feedback.type === 'success' && (
            <Link href="/public/keranjang" className="underline font-semibold ml-4">
              Lihat Keranjang &rarr;
            </Link>
          )}
        </div>
      )}

      {/* Grid Buku */}
      {loading ? (
        <p className="text-sm text-muted">Memuat koleksi buku...</p>
      ) : books.length === 0 ? (
        <div className="border border-garis rounded-none p-12 text-center text-sm text-muted">
          Buku tidak ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {books.map((book) => {
            const outOfStock = Number(book.stok) <= 0;
            return (
              <div
                key={book.id}
                className="bg-white rounded-none border border-garis p-7 flex flex-col shadow-[0_2px_4px_rgba(0,0,0,0.02)] hover:shadow-md transition-shadow"
              >
                <Link
                  href={`/public/buku/${book.slug}`}
                  className="h-55 flex items-center justify-center mb-4 overflow-hidden"
                >
                  {book.cover_url ? (
                    <img
                      src={book.cover_url}
                      alt={book.judul}
                      className="max-h-full max-w-full object-contain shadow-[0_4px_8px_rgba(0,0,0,0.1)]"
                    />
                  ) : (
                    <div className="w-35 h-47.5 bg-violet/10 text-plum rounded-none flex items-center justify-center text-center p-3 font-serif-custom text-[14px] font-semibold">
                      {book.judul}
                    </div>
                  )}
                </Link>

                <span className="self-start px-2.5 py-1 text-[0.65rem] font-semibold text-white bg-plum rounded-full uppercase mb-2">
                  {book.kategori || book.mapel || 'BUKU OLIMPIADE'}
                </span>

                <Link href={`/public/buku/${book.slug}`}>
                  <h3 className="font-serif-custom text-[17px] font-semibold text-plum mb-1.5 leading-[1.3] line-clamp-2 hover:text-magenta">
                    {book.judul}
                  </h3>
                </Link>

                <div className="text-[0.88rem] font-semibold text-magenta mb-3.5">
                  {formatRupiah(book.harga)}
                </div>

                <div className="flex gap-2 mt-auto">
                  <Link
                    href={`/public/buku/${book.slug}`}
                    className="inline-flex items-center justify-center grow border border-garis hover:bg-gading py-2 rounded-none text-[0.72rem] font-semibold uppercase text-center text-plum transition-colors min-h-12"
                  >
                    BELI BUKU
                  </Link>
                  <button
                    type="button"
                    disabled={outOfStock || addingId === book.id}
                    onClick={() => handleQuickAddCart(book)}
                    title={outOfStock ? 'Stok habis' : 'Tambah ke keranjang'}
                    className="bg-plum hover:bg-magenta disabled:opacity-40 text-white w-12.5 h-12.5 rounded-none flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    {addingId === book.id ? (
                      <span className="text-[10px]">...</span>
                    ) : (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="9" cy="21" r="1" />
                        <circle cx="20" cy="21" r="1" />
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {meta.last_page > 1 && (
        <div className="flex items-center justify-between mt-8 text-xs text-muted">
          <span>
            Halaman {meta.current_page} dari {meta.last_page}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center justify-center min-h-12 px-3.5 py-2 border border-garis rounded-none font-semibold disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center justify-center px-3.5 py-2 border border-garis rounded-none font-semibold disabled:opacity-40 cursor-pointer min-h-12"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}