'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import OrderDetailModal from './components/OrderDetailModal';

const STATUS_TABS = [
  { value: '', label: 'Semua' },
  { value: 'menunggu_bayar', label: 'Menunggu Bayar' },
  { value: 'dibayar', label: 'Dibayar' },
  { value: 'dikirim', label: 'Dikirim' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'batal', label: 'Batal' },
  { value: 'kadaluarsa', label: 'Kadaluarsa' },
];

const STATUS_STYLE = {
  menunggu_bayar: {
    label: 'Menunggu Bayar',
    badge: 'bg-[#fff4e5] text-orange',
  },
  dibayar: {
    label: 'Dibayar',
    badge: 'bg-[#e6f6ee] text-[#1f7a4d]',
  },
  dikirim: {
    label: 'Dikirim',
    badge: 'bg-sidebarActive text-purpleDark',
  },
  selesai: {
    label: 'Selesai',
    badge: 'bg-[#eef2ff] text-[#3730a3]',
  },
  batal: {
    label: 'Batal',
    badge: 'bg-red/10 text-red',
  },
  kadaluarsa: {
    label: 'Kadaluarsa',
    badge: 'bg-[#f3f4f6] text-textGray',
  },
};

function formatRupiah(val) {
  const num = Number(val || 0);
  return `Rp ${num.toLocaleString('id-ID')}`;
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

function formatWaNumber(hp) {
  if (!hp) return '';
  const digits = String(hp).replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export default function PesananPage() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [shippingId, setShippingId] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      if (statusFilter) params.set('status', statusFilter);
      if (searchQuery) params.set('q', searchQuery);

      const data = await apiFetch(`/admin/orders?${params.toString()}`);
      setOrders(data?.orders || []);
      setMeta(data?.meta || { current_page: 1, last_page: 1, per_page: 20, total: 0 });
    } catch (err) {
      if (err.status === 404) {
        setOrders([]);
        setMeta({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
      } else {
        setError(err.message || 'Gagal memuat daftar pesanan.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, searchQuery]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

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

  async function handleShip(order) {
    if (!window.confirm(`Tandai pesanan "${order.kode}" atas nama ${order.penerima} sebagai DIKIRIM?`)) {
      return;
    }

    setShippingId(order.id);
    setError('');
    setSuccess('');

    try {
      await apiFetch(`/admin/orders/${order.id}/ship`, { method: 'PATCH' });
      setSuccess(`Pesanan ${order.kode} berhasil ditandai sebagai dikirim.`);
      await loadOrders();
    } catch (err) {
      setError(err.message || 'Gagal memproses pengiriman pesanan.');
    } finally {
      setShippingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold text-pink mb-1">Manajemen</p>
          <h1 className="font-serif-custom text-2xl font-semibold">Pesanan Buku</h1>
        </div>

        <span className="text-xs text-textGray font-body">Total: {meta.total} pesanan</span>
      </div>

      {/* Filter Status & Pencarian */}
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
                  setSuccess('');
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

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 w-full md:w-auto">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari kode pesanan atau penerima..."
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

      {error && (
        <div className="mb-4 p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}
      {success && (
        <div className="mb-4 p-3 rounded-[3px] bg-[#e6f6ee] border border-teal/30 text-teal text-xs font-body">
          {success}
        </div>
      )}

      {/* Tabel Pesanan */}
      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat daftar pesanan...</p>
        ) : orders.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">Belum ada pesanan pada filter yang dipilih.</p>
        ) : (
          <table className="w-full min-w-[900px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Kode Order</th>
                <th className="py-3 px-4 font-semibold">Pemesan</th>
                <th className="py-3 px-4 font-semibold">Penerima & Alamat</th>
                <th className="py-3 px-4 font-semibold">Total Harga</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {orders.map((order) => {
                const statusInfo = STATUS_STYLE[order.status] || {
                  label: order.status,
                  badge: 'bg-[#f3f4f6] text-textGray',
                };
                const waClean = formatWaNumber(order.no_hp);
                const isShipping = shippingId === order.id;

                return (
                  <tr key={order.id} className="hover:bg-[#fcfcfc]">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-[3px] bg-sidebarActive text-purpleDark text-xs font-semibold">
                        {order.kode}
                      </span>
                      <p className="text-[11px] text-textGray mt-1">{formatTanggalWaktu(order.created_at)}</p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#1f1f1f]">{order.user?.name || '-'}</p>
                      <p className="text-xs text-textGray">{order.user?.email || '-'}</p>
                    </td>

                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-[#1f1f1f]">{order.penerima}</p>
                        {waClean && (
                          <a
                            href={`https://wa.me/${waClean}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-teal hover:underline whitespace-nowrap"
                          >
                            (+{waClean})
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-textGray line-clamp-2 mt-0.5">{order.alamat_lengkap}</p>
                    </td>

                    <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                      {formatRupiah(order.total_harga)}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-[3px] text-[11px] font-semibold uppercase ${statusInfo.badge}`}
                      >
                        {statusInfo.label}
                      </span>
                      {order.status === 'dibayar' && order.paid_at && (
                        <p className="text-[11px] text-textGray mt-1">Dibayar: {formatTanggalWaktu(order.paid_at)}</p>
                      )}
                      {order.status === 'menunggu_bayar' && order.expired_at && (
                        <p className="text-[11px] text-textGray mt-1">Batas: {formatTanggalWaktu(order.expired_at)}</p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(order.id)}
                          className="px-3 py-1 rounded-[3px] border border-border text-xs font-semibold text-purpleDark hover:bg-sidebarActive cursor-pointer"
                        >
                          Detail
                        </button>

                        {order.status === 'dibayar' && (
                          <button
                            type="button"
                            disabled={isShipping}
                            onClick={() => handleShip(order)}
                            className="px-3 py-1 rounded-[3px] bg-purpleDark text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                          >
                            {isShipping ? 'Memproses...' : 'Kirim'}
                          </button>
                        )}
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
            Halaman {meta.current_page} dari {meta.last_page} (Total {meta.total} pesanan)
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

      {/* Modal Detail Pesanan */}
      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          shipping={shippingId === selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onShip={async (ord) => {
            await handleShip(ord);
            setSelectedOrderId(null);
          }}
        />
      )}
    </div>
  );
}