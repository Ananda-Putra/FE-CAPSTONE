'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
}

function DetailBukuContent() {
  const { slug } = useParams();
  const router = useRouter();

  const [book, setBook] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);

    apiFetch(`/books/${slug}`)
      .then((res) => {
        if (!active) return;
        setBook(res?.book || res);
      })
      .catch((err) => {
        if (!active) return;
        setFeedback({ type: 'error', text: err.message || 'Buku tidak ditemukan.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  function adjustQty(delta) {
    if (!book) return;
    const maxStok = Math.max(1, Number(book.stok || 1));
    setQty((prev) => Math.min(maxStok, Math.max(1, prev + delta)));
  }

  function handleBuyNow() {
    if (!book || Number(book.stok) <= 0) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setFeedback({
        type: 'error',
        text: 'Silakan login terlebih dahulu untuk membeli buku.',
      });
      return;
    }

    router.push(`/public/keranjang?mode=direct&slug=${encodeURIComponent(book.slug)}&qty=${qty}`);
  }

  async function handleAddCart() {
    if (!book || Number(book.stok) <= 0) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setFeedback({
        type: 'error',
        text: 'Silakan login terlebih dahulu untuk menambahkan buku ke keranjang.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: '', text: '' });

    try {
      await apiFetch('/cart', {
        method: 'POST',
        body: JSON.stringify({ book_id: book.id, qty }),
      });
      window.dispatchEvent(new Event('cart-updated'));

      setFeedback({
        type: 'success',
        text: `${qty}x "${book.judul}" berhasil dimasukkan ke keranjang.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal memproses permintaan.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
      <button
        type="button"
        onClick={() => router.push('/public/buku')}
        className="w-12 h-12 rounded-full bg-garis hover:bg-garis flex items-center justify-center mb-6 text-muted cursor-pointer"
      >
        &#x2190;
      </button>

      <span className="text-[0.85rem] text-muted block mb-5">
        Buku persiapan untuk kompetisi
      </span>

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
              Buka Keranjang &rarr;
            </Link>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Memuat detail buku...</p>
      ) : !book ? (
        <div className="border border-garis rounded-none p-10 text-center text-sm text-muted">
          Buku tidak tersedia.
        </div>
      ) : (
        <div className="border border-garis rounded-none p-7 sm:p-10 grid grid-cols-1 md:grid-cols-[320px_1fr] gap-10 items-center bg-white">
          <div className="w-full aspect-3/4 bg-gading border border-garis flex items-center justify-center overflow-hidden">
            {book.cover_url ? (
              <img
                src={book.cover_url}
                alt={book.judul}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-violet/10 text-plum rounded-none flex items-center justify-center text-center p-4 font-semibold text-sm">
                {book.judul}
              </div>
            )}
          </div>

          <div>
            <span className="inline-block px-2.5 py-1 text-[0.65rem] font-semibold text-white bg-plum rounded-full uppercase mb-3">
              {book.kategori || book.mapel || 'BUKU OLIMPIADE'}
            </span>

            <h1 className="text-2xl sm:text-[2rem] font-semibold text-plum tracking-[-0.5px] leading-tight mb-2">
              {book.judul}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-[0.78rem] font-semibold text-muted mb-3">
              <span>STOK : {book.stok}</span>
              {book.penulis && <span>· Oleh {book.penulis}</span>}
              {book.penerbit && <span>· {book.penerbit}</span>}
            </div>

            <div className="text-[1.8rem] font-semibold text-magenta mb-4">
              {formatRupiah(book.harga)}
            </div>

            <p className="text-[0.85rem] text-muted leading-[1.6] mb-6 whitespace-pre-line">
              {book.deskripsi ||
                'Kumpulan teknik, pola soal, dan pembahasan bertahap dari soal olimpiade tingkat kota hingga nasional.'}
            </p>

            {Number(book.stok) <= 0 ? (
              <p className="text-xs font-semibold text-error">Stok buku sedang habis.</p>
            ) : (
              <div className="flex flex-wrap gap-4 items-center">
                <div className="flex items-center border border-garis rounded-none">
                  <button
                    type="button"
                    onClick={() => adjustQty(-1)}
                    className="w-12 h-12 text-lg font-semibold hover:bg-gading cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="text"
                    value={qty}
                    readOnly
                    className="w-10 text-center font-semibold text-[0.95rem] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => adjustQty(1)}
                    className="w-12 h-12 text-lg font-semibold hover:bg-gading cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBuyNow}
                  className="inline-flex items-center justify-center bg-white text-muted border border-garis hover:bg-gading py-3 px-8 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                >
                  BELI BUKU
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleAddCart}
                  title="Tambah ke keranjang"
                  className="bg-plum hover:bg-magenta text-white w-12 h-12 rounded-none flex items-center justify-center cursor-pointer"
                >
                  <svg
                    width="18"
                    height="18"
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
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DetailBukuPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
          <p className="text-sm text-muted">Memuat detail buku...</p>
        </div>
      }
    >
      <DetailBukuContent />
    </Suspense>
  );
}