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
    <div className="max-w-285 mx-auto px-5 pt-10 pb-20">
      <button
        type="button"
        onClick={() => router.push('/public/buku')}
        className="w-8 h-8 rounded-full bg-[#e5e7eb] hover:bg-gray-300 flex items-center justify-center mb-6 text-[#374151] cursor-pointer"
      >
        &#x2190;
      </button>

      <span className="text-[0.85rem] text-[#6b7280] block mb-5">
        Buku persiapan untuk kompetisi
      </span>

      {feedback.text && (
        <div
          className={`mb-6 px-4 py-3 rounded-md text-xs font-semibold flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-[#f0fdf4] border-[#10b981] text-[#065f46]'
              : 'bg-red-50 border-red-300 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          {feedback.type === 'success' && (
            <Link href="/public/keranjang" className="underline font-bold ml-4">
              Buka Keranjang &rarr;
            </Link>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#6b7280]">Memuat detail buku...</p>
      ) : !book ? (
        <div className="border border-[#e5e7eb] rounded-lg p-10 text-center text-sm text-[#6b7280]">
          Buku tidak tersedia.
        </div>
      ) : (
        <div className="border border-[#e5e7eb] rounded-lg p-6 sm:p-10 grid grid-cols-1 md:grid-cols-[320px_1fr] gap-10 items-center bg-white">
          <div className="flex items-center justify-center">
            {book.cover_url ? (
              <img
                src={book.cover_url}
                alt={book.judul}
                className="max-w-full max-h-85 object-contain shadow-md"
              />
            ) : (
              <div className="w-55 h-75 bg-[#f3e8ff] text-[#2b0c3d] rounded flex items-center justify-center text-center p-4 font-bold text-sm">
                {book.judul}
              </div>
            )}
          </div>

          <div>
            <span className="inline-block px-2.5 py-1 text-[0.65rem] font-extrabold text-white bg-[#3b0764] rounded-sm uppercase mb-3">
              {book.kategori || book.mapel || 'BUKU OLIMPIADE'}
            </span>

            <h1 className="text-2xl sm:text-[2rem] font-extrabold text-[#2b0c3d] tracking-[-0.5px] leading-tight mb-2">
              {book.judul}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-[0.78rem] font-bold text-[#6b7280] mb-3">
              <span>STOK : {book.stok}</span>
              {book.penulis && <span>· Oleh {book.penulis}</span>}
              {book.penerbit && <span>· {book.penerbit}</span>}
            </div>

            <div className="text-[1.8rem] font-extrabold text-[#db2777] mb-4">
              {formatRupiah(book.harga)}
            </div>

            <p className="text-[0.85rem] text-[#6b7280] leading-[1.6] mb-6 whitespace-pre-line">
              {book.deskripsi ||
                'Kumpulan teknik, pola soal, dan pembahasan bertahap dari soal olimpiade tingkat kota hingga nasional.'}
            </p>

            {Number(book.stok) <= 0 ? (
              <p className="text-xs font-bold text-red-600">Stok buku sedang habis.</p>
            ) : (
              <div className="flex flex-wrap gap-4 items-center">
                <div className="flex items-center border border-[#d1d5db] rounded-sm">
                  <button
                    type="button"
                    onClick={() => adjustQty(-1)}
                    className="w-9 h-9 text-lg font-semibold hover:bg-gray-50 cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="text"
                    value={qty}
                    readOnly
                    className="w-10 text-center font-bold text-[0.95rem] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => adjustQty(1)}
                    className="w-9 h-9 text-lg font-semibold hover:bg-gray-50 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBuyNow}
                  className="bg-white text-[#374151] border border-[#d1d5db] hover:bg-gray-50 py-3 px-8 rounded-md text-[0.82rem] font-extrabold tracking-[0.5px] uppercase cursor-pointer"
                >
                  BELI BUKU
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleAddCart}
                  title="Tambah ke keranjang"
                  className="bg-[#24143a] hover:bg-[#331b57] text-white w-11 h-11 rounded-md flex items-center justify-center cursor-pointer"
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
        <div className="max-w-285 mx-auto px-5 pt-10 pb-20">
          <p className="text-sm text-[#6b7280]">Memuat detail buku...</p>
        </div>
      }
    >
      <DetailBukuContent />
    </Suspense>
  );
}