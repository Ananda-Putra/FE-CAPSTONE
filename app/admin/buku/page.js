'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, getStorageUrl } from '@/lib/api';

function formatRupiah(val) {
  const num = Number(val || 0);
  return num === 0 ? 'Gratis' : `Rp ${num.toLocaleString('id-ID')}`;
}

export default function BookListPage() {
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 15, total: 0 });
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      if (searchQuery) params.set('q', searchQuery);

      const data = await apiFetch(`/admin/books?${params.toString()}`);
      setBooks(data?.books || []);
      setMeta(data?.meta || { current_page: 1, last_page: 1, per_page: 15, total: 0 });
    } catch (err) {
      if (err.status === 404) {
        setBooks([]);
        setMeta({ current_page: 1, last_page: 1, per_page: 15, total: 0 });
      } else {
        setError(err.message || 'Gagal memuat daftar buku.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  }

  function handleResetSearch() {
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }

  async function handleDelete(book) {
    if (!window.confirm(`Hapus buku "${book.judul}"?`)) return;

    setDeletingId(book.id);
    setError('');
    try {
      await apiFetch(`/admin/books/${book.id}`, { method: 'DELETE' });
      loadBooks();
    } catch (err) {
      setError(err.message || 'Gagal menghapus buku.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold text-pink mb-1">Manajemen</p>
          <h1 className="font-serif-custom text-2xl font-semibold">Katalog Buku</h1>
        </div>

        <Link
          href="/admin/buku/tambah"
          className="inline-flex items-center justify-center w-full sm:w-auto px-4 py-2 rounded-[3px] bg-purpleDark text-white text-sm font-body font-semibold hover:opacity-90"
        >
          + Tambah Buku
        </Link>
      </div>

      {/* Bar Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari judul buku atau penulis..."
            className="w-full sm:w-72 border border-border rounded-[3px] px-3 py-1.5 text-xs font-body bg-white focus:outline-none focus:border-purpleDark"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-[3px] bg-purpleDark text-white text-xs font-body font-semibold hover:opacity-90 cursor-pointer"
          >
            Cari
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={handleResetSearch}
              className="px-2.5 py-1.5 rounded-[3px] border border-border bg-white text-xs font-body text-textGray hover:bg-[#fafafa] cursor-pointer"
            >
              Reset
            </button>
          )}
        </form>

        <span className="text-xs text-textGray font-body">Total: {meta.total} buku</span>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}

      {/* Tabel Buku */}
      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat daftar buku...</p>
        ) : books.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">Belum ada buku yang sesuai dengan pencarian.</p>
        ) : (
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Buku</th>
                <th className="py-3 px-4 font-semibold">Penulis</th>
                <th className="py-3 px-4 font-semibold">Harga</th>
                <th className="py-3 px-4 font-semibold">Stok</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {books.map((book) => {
                const cover = getStorageUrl(book.cover);
                const isActive = Boolean(book.is_active);
                const stokNum = Number(book.stok ?? 0);

                return (
                  <tr key={book.id} className="group hover:bg-[#fcfcfc]">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {cover ? (
                          <img
                            src={cover}
                            alt={book.judul}
                            className="w-11 h-14 rounded-[3px] object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-14 rounded-[3px] bg-[#f5f5f5] border border-border flex items-center justify-center text-[10px] text-textGray text-center shrink-0">
                            No Cover
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-[#1f1f1f] truncate">{book.judul}</p>
                            {book.slug && (
                              <span
                                title={`Slug: /${book.slug}`}
                                className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 inline-flex items-center px-2 py-0.5 rounded-[3px] bg-sidebarActive border border-purpleDark/20 text-[11px] text-purpleDark shrink-0"
                              >
                                /{book.slug}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-textGray line-clamp-1 max-w-md">{book.deskripsi}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[#1f1f1f] whitespace-nowrap">{book.penulis}</td>

                    <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                      {formatRupiah(book.harga)}
                    </td>

                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          stokNum === 0 ? 'text-red' : stokNum <= 5 ? 'text-orange' : 'text-[#1f1f1f]'
                        }`}
                      >
                        {stokNum} eks
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-[3px] text-[11px] font-semibold uppercase ${
                          isActive ? 'bg-[#e6f6ee] text-teal' : 'bg-[#f3f4f6] text-textGray'
                        }`}
                      >
                        {isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/buku/${book.id}/edit`}
                          className="px-3 py-1 rounded-[3px] border border-border text-xs font-semibold text-purpleDark hover:bg-sidebarActive"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === book.id}
                          onClick={() => handleDelete(book)}
                          className="px-3 py-1 rounded-[3px] border border-red/30 text-xs font-semibold text-red hover:bg-red/10 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingId === book.id ? '...' : 'Hapus'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {meta.last_page > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-4 text-xs font-body text-textGray">
          <span>
            Halaman {meta.current_page} dari {meta.last_page} (Total {meta.total} buku)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-[3px] bg-white border border-border disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-[3px] bg-white border border-border disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}