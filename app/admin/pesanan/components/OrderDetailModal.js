'use client';

import { useEffect, useState } from 'react';
import { apiFetch, getStorageUrl } from '@/lib/api';

const STATUS_LABEL = {
  menunggu_bayar: { label: 'Menunggu Bayar', badge: 'bg-[#fff4e5] text-orange' },
  dibayar: { label: 'Dibayar', badge: 'bg-[#e6f6ee] text-[#1f7a4d]' },
  dikirim: { label: 'Dikirim', badge: 'bg-sidebarActive text-purpleDark' },
  selesai: { label: 'Selesai', badge: 'bg-[#eef2ff] text-[#3730a3]' },
  batal: { label: 'Batal', badge: 'bg-red/10 text-red' },
  kadaluarsa: { label: 'Kadaluarsa', badge: 'bg-[#f3f4f6] text-textGray' },
};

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

function formatWaNumber(hp) {
  if (!hp) return '';
  const digits = String(hp).replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export default function OrderDetailModal({ orderId, shipping, onClose, onShip }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    setLoading(true);
    setError('');

    apiFetch(`/admin/orders/${orderId}`)
      .then((data) => {
        if (!active) return;
        setOrder(data?.order || data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Gagal memuat detail pesanan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  const statusInfo = order
    ? STATUS_LABEL[order.status] || { label: order.status, badge: 'bg-[#f3f4f6] text-textGray' }
    : null;
  const waClean = order ? formatWaNumber(order.no_hp) : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-border rounded-[3px] w-full max-w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold text-pink uppercase">Detail Pesanan</p>
            <h2 className="font-serif-custom text-lg font-semibold wrap-break-word">
              {order ? order.kode : `Order #${orderId}`}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {statusInfo && (
              <span
                className={`px-2.5 py-0.5 rounded-[3px] text-[11px] font-body font-semibold uppercase ${statusInfo.badge}`}
              >
                {statusInfo.label}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 rounded-[3px] border border-border text-xs font-body text-textGray hover:bg-[#fafafa] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 font-body text-sm space-y-5">
          {loading ? (
            <p className="text-textGray">Memuat detail pesanan...</p>
          ) : error ? (
            <p className="text-red text-xs">{error}</p>
          ) : !order ? null : (
            <>
              {/* Info Pemesan & Pengiriman */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-border rounded-[3px] p-3.5 bg-[#fafafa]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-2">
                    Akun Pemesan
                  </p>
                  <p className="font-semibold text-[#1f1f1f]">{order.user?.name || '-'}</p>
                  <p className="text-xs text-textGray">{order.user?.email || '-'}</p>
                  {order.user?.phone && <p className="text-xs text-textGray mt-0.5">Telp: {order.user.phone}</p>}

                  <div className="mt-3 pt-2.5 border-t border-[#e8e8e8] text-xs text-textGray space-y-0.5">
                    <p>Dibuat: {formatTanggalWaktu(order.created_at)}</p>
                    <p>Batas Bayar: {formatTanggalWaktu(order.expired_at)}</p>
                    {order.paid_at && <p className="text-teal">Dibayar: {formatTanggalWaktu(order.paid_at)}</p>}
                  </div>
                </div>

                <div className="border border-border rounded-[3px] p-3.5 bg-[#fafafa]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-2">
                    Tujuan Pengiriman
                  </p>
                  <p className="font-semibold text-[#1f1f1f]">{order.penerima}</p>
                  {waClean ? (
                    <a
                      href={`https://wa.me/${waClean}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs text-teal hover:underline mt-0.5"
                    >
                      WhatsApp: +{waClean}
                    </a>
                  ) : (
                    <p className="text-xs text-textGray">{order.no_hp || '-'}</p>
                  )}
                  <p className="text-xs text-textGray mt-2 whitespace-pre-line">{order.alamat_lengkap}</p>
                </div>
              </div>

              {/* Item Buku */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-2">
                  Item Buku Dipesan
                </p>
                <div className="border border-border rounded-[3px] divide-y divide-[#eee]">
                  {(order.items || []).length === 0 ? (
                    <p className="p-4 text-xs text-textGray">Tidak ada detail item buku.</p>
                  ) : (
                    order.items.map((item, idx) => {
                      const book = item.book || {};
                      const cover = getStorageUrl(book.cover);
                      const qty = Number(item.qty ?? item.jumlah ?? item.quantity ?? 1);
                      const unitPrice = Number(item.harga ?? item.price ?? book.harga ?? 0);
                      const subtotal = Number(item.subtotal ?? qty * unitPrice);

                      return (
                        <div key={item.id || idx} className="p-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {cover ? (
                              <img
                                src={cover}
                                alt={book.judul || 'Cover buku'}
                                className="w-10 h-13 rounded-[3px] object-cover border border-border shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-13 rounded-[3px] bg-[#f5f5f5] border border-border flex items-center justify-center text-[9px] text-textGray text-center shrink-0">
                                No Cover
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-[#1f1f1f] text-xs truncate">
                                {book.judul || 'Buku tidak tersedia'}
                              </p>
                              <p className="text-[11px] text-textGray">
                                {qty} × {formatRupiah(unitPrice)}
                              </p>
                            </div>
                          </div>

                          <p className="text-xs font-semibold text-[#1f1f1f] whitespace-nowrap">
                            {formatRupiah(subtotal)}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Total & Aksi */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-border">
                <div>
                  <span className="text-xs text-textGray">Total Pembayaran</span>
                  <p className="font-serif-custom text-lg font-semibold text-purpleDark">
                    {formatRupiah(order.total_harga)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {order.status === 'dibayar' && (
                    <button
                      type="button"
                      disabled={shipping}
                      onClick={() => onShip(order)}
                      className="px-4 py-2 rounded-[3px] bg-purpleDark text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {shipping ? 'Memproses...' : 'Tandai Dikirim'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-[3px] border border-border text-xs font-semibold text-textGray hover:bg-[#fafafa] cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}