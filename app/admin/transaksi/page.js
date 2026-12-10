'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import PaymentDetailModal from './components/PaymentDetailModal';

const STATUS_TABS = [
  { value: '', label: 'Semua' },
  { value: 'pending', label: 'Menunggu Bayar' },
  { value: 'paid', label: 'Berhasil' },
  { value: 'expired', label: 'Kadaluarsa' },
  { value: 'failed', label: 'Gagal / Batal' },
];

function getStatusBadge(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'settlement' || s === 'capture') {
    return { label: 'Berhasil', badge: 'bg-[#e6f6ee] text-[#1f7a4d]' };
  }
  if (s === 'pending') {
    return { label: 'Menunggu Bayar', badge: 'bg-[#fff4e5] text-orange' };
  }
  if (s === 'expire' || s === 'expired') {
    return { label: 'Kadaluarsa', badge: 'bg-[#f3f4f6] text-textGray' };
  }
  if (s === 'cancel' || s === 'deny' || s === 'failure') {
    return { label: 'Gagal / Batal', badge: 'bg-red/10 text-red' };
  }
  return { label: status || '-', badge: 'bg-[#f3f4f6] text-textGray' };
}

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
}

function formatTanggalWaktu(val) {
  if (!val) return '-';
  return new Date(val).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPaymentType(type) {
  if (!type) return '';
  return String(type).replace(/_/g, ' ').toUpperCase();
}

export default function TransaksiPage() {
  const [payments, setPayments] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [jenisFilter, setJenisFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [error, setError] = useState('');

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      if (statusFilter) params.set('status', statusFilter);
      if (jenisFilter) params.set('jenis', jenisFilter);
      if (searchQuery) params.set('q', searchQuery);

      const data = await apiFetch(`/admin/payments?${params.toString()}`);
      setPayments(data?.payments || []);
      setMeta(data?.meta || { current_page: 1, last_page: 1, per_page: 20, total: 0 });
    } catch (err) {
      if (err.status === 404) {
        setPayments([]);
        setMeta({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
      } else {
        setError(err.message || 'Gagal memuat riwayat transaksi.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, jenisFilter, searchQuery]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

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

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold text-pink mb-1">Manajemen</p>
          <h1 className="font-serif-custom text-2xl font-semibold">Riwayat Transaksi</h1>
        </div>

        <span className="text-xs text-textGray font-body">Total: {meta.total} transaksi</span>
      </div>

      {/* Bar Filter Status, Jenis & Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-[3px] text-xs font-body font-semibold border cursor-pointer ${
                  active
                    ? 'bg-purpleDark text-white border-purpleDark'
                    : 'bg-white text-textGray border-border hover:bg-[#fafafa]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full md:w-auto">
          <select
            value={jenisFilter}
            onChange={(e) => {
              setJenisFilter(e.target.value);
              setPage(1);
            }}
            className="border border-border rounded-[3px] px-3 py-1.5 text-xs font-body bg-white focus:outline-none focus:border-purpleDark"
          >
            <option value="">Semua Jenis</option>
            <option value="event">Pendaftaran Event</option>
            <option value="order">Pesanan Buku</option>
          </select>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1 md:flex-initial">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari ID Midtrans, kode, atau nama..."
              className="w-full md:w-64 border border-border rounded-[3px] px-3 py-1.5 text-xs font-body bg-white focus:outline-none focus:border-purpleDark"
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
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}

      {/* Tabel Transaksi */}
      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat riwayat transaksi...</p>
        ) : payments.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">Belum ada transaksi pada filter yang dipilih.</p>
        ) : (
          <table className="w-full min-w-[960px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Midtrans Order ID</th>
                <th className="py-3 px-4 font-semibold">Jenis Transaksi</th>
                <th className="py-3 px-4 font-semibold">Pelanggan & Keterangan</th>
                <th className="py-3 px-4 font-semibold">Nominal & Metode</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {payments.map((pay) => {
                const isEvent = Boolean(pay.registration_id);
                const statusInfo = getStatusBadge(pay.transaction_status);
                const isPaid = ['settlement', 'capture'].includes(String(pay.transaction_status).toLowerCase());

                const namaPelanggan = isEvent
                  ? pay.registration?.nama_lengkap || pay.registration?.user?.name || '-'
                  : pay.order?.penerima || pay.order?.user?.name || '-';

                const keterangan = isEvent
                  ? pay.registration?.event?.judul || 'Pendaftaran Event'
                  : `Order Buku (${pay.order?.kode || '-'})`;

                const kodeRef = isEvent ? pay.registration?.kode : pay.order?.kode;

                return (
                  <tr key={pay.id} className="hover:bg-[#fcfcfc]">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-[3px] bg-sidebarActive text-purpleDark text-xs font-semibold">
                        {pay.midtrans_order_id}
                      </span>
                      <p className="text-[11px] text-textGray mt-1">{formatTanggalWaktu(pay.created_at)}</p>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-semibold ${
                          isEvent ? 'bg-[#eef2ff] text-[#3730a3]' : 'bg-[#fdf2f8] text-pink'
                        }`}
                      >
                        {isEvent ? 'Event' : 'Buku'}
                      </span>
                      {kodeRef && <p className="text-[11px] text-textGray mt-1">Ref: {kodeRef}</p>}
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#1f1f1f]">{namaPelanggan}</p>
                      <p className="text-xs text-textGray line-clamp-1 max-w-xs">{keterangan}</p>
                    </td>

                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <p className="font-semibold text-[#1f1f1f]">{formatRupiah(pay.gross_amount)}</p>
                      {pay.payment_type && (
                        <p className="text-[11px] text-textGray mt-0.5">{formatPaymentType(pay.payment_type)}</p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-[3px] text-[11px] font-semibold uppercase ${statusInfo.badge}`}
                      >
                        {statusInfo.label}
                      </span>
                      {isPaid && pay.paid_at && (
                        <p className="text-[11px] text-textGray mt-1">Lunas: {formatTanggalWaktu(pay.paid_at)}</p>
                      )}
                      {pay.transaction_status === 'pending' && pay.expired_at && (
                        <p className="text-[11px] text-textGray mt-1">Batas: {formatTanggalWaktu(pay.expired_at)}</p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedPaymentId(pay.id)}
                        className="px-3 py-1 rounded-[3px] border border-border text-xs font-semibold text-purpleDark hover:bg-sidebarActive cursor-pointer"
                      >
                        Detail
                      </button>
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
            Halaman {meta.current_page} dari {meta.last_page} (Total {meta.total} transaksi)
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

      {/* Modal Detail Transaksi */}
      {selectedPaymentId && (
        <PaymentDetailModal
          paymentId={selectedPaymentId}
          onClose={() => setSelectedPaymentId(null)}
        />
      )}
    </div>
  );
}