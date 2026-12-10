'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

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
  if (!type) return '-';
  return String(type).replace(/_/g, ' ').toUpperCase();
}

export default function PaymentDetailModal({ paymentId, onClose }) {
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!paymentId) return;
    let active = true;
    setLoading(true);
    setError('');

    apiFetch(`/admin/payments/${paymentId}`)
      .then((data) => {
        if (!active) return;
        setPayment(data?.payment || data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Gagal memuat detail transaksi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [paymentId]);

  const statusInfo = payment ? getStatusBadge(payment.transaction_status) : null;
  const isEvent = Boolean(payment?.registration_id);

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
            <p className="text-[11px] font-bold text-pink uppercase">Detail Transaksi</p>
            <h2 className="font-serif-custom text-lg font-semibold break-words">
              {payment ? payment.midtrans_order_id : `Transaksi #${paymentId}`}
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
            <p className="text-textGray">Memuat detail transaksi...</p>
          ) : error ? (
            <p className="text-red text-xs">{error}</p>
          ) : !payment ? null : (
            <>
              {/* Ringkasan Gateway */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-border rounded-[3px] p-3.5 bg-[#fafafa] space-y-1 text-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-1.5">
                    Info Midtrans
                  </p>
                  <p>
                    <span className="text-textGray">Order ID:</span>{' '}
                    <span className="font-semibold text-[#1f1f1f]">{payment.midtrans_order_id}</span>
                  </p>
                  {payment.transaction_id && (
                    <p className="break-all">
                      <span className="text-textGray">Transaction ID:</span>{' '}
                      <span className="font-semibold text-[#1f1f1f]">{payment.transaction_id}</span>
                    </p>
                  )}
                  <p>
                    <span className="text-textGray">Metode Bayar:</span>{' '}
                    <span className="font-semibold text-[#1f1f1f]">{formatPaymentType(payment.payment_type)}</span>
                  </p>
                  <p>
                    <span className="text-textGray">Status Raw:</span>{' '}
                    <span className="font-semibold text-[#1f1f1f]">{payment.transaction_status}</span>
                    {payment.fraud_status && ` (Fraud: ${payment.fraud_status})`}
                  </p>
                  <p>
                    <span className="text-textGray">Dibuat:</span> {formatTanggalWaktu(payment.created_at)}
                  </p>
                  {payment.paid_at ? (
                    <p className="text-teal">
                      <span>Waktu Lunas:</span> <span className="font-semibold">{formatTanggalWaktu(payment.paid_at)}</span>
                    </p>
                  ) : (
                    <p>
                      <span className="text-textGray">Batas Bayar:</span> {formatTanggalWaktu(payment.expired_at)}
                    </p>
                  )}
                </div>

                {/* Detail Objek Transaksi */}
                {isEvent && payment.registration ? (
                  <div className="border border-border rounded-[3px] p-3.5 bg-[#fafafa] space-y-1 text-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-1.5">
                      Pendaftaran Event ({payment.registration.kode})
                    </p>
                    <p className="font-semibold text-[#1f1f1f] text-sm">
                      {payment.registration.event?.judul || '-'}
                    </p>
                    <p>
                      <span className="text-textGray">Peserta:</span> {payment.registration.nama_lengkap}
                    </p>
                    <p>
                      <span className="text-textGray">Sekolah:</span> {payment.registration.asal_sekolah} (
                      {payment.registration.jenjang})
                    </p>
                    {payment.registration.subject?.nama && (
                      <p>
                        <span className="text-textGray">Mapel:</span> {payment.registration.subject.nama}
                      </p>
                    )}
                    <p>
                      <span className="text-textGray">Akun:</span> {payment.registration.user?.email || '-'}
                    </p>
                  </div>
                ) : payment.order ? (
                  <div className="border border-border rounded-[3px] p-3.5 bg-[#fafafa] space-y-1 text-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-1.5">
                      Pesanan Buku ({payment.order.kode})
                    </p>
                    <p className="font-semibold text-[#1f1f1f] text-sm">{payment.order.penerima}</p>
                    <p>
                      <span className="text-textGray">No. HP:</span> {payment.order.no_hp}
                    </p>
                    <p className="text-textGray line-clamp-2">{payment.order.alamat_lengkap}</p>
                    <p>
                      <span className="text-textGray">Akun:</span> {payment.order.user?.email || '-'}
                    </p>
                  </div>
                ) : null}
              </div>

              {/* Rincian Item jika Pesanan Buku */}
              {!isEvent && payment.order?.items?.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-2">
                    Rincian Buku
                  </p>
                  <div className="border border-border rounded-[3px] divide-y divide-[#eee]">
                    {payment.order.items.map((item, idx) => {
                      const qty = Number(item.qty ?? 1);
                      const price = Number(item.harga_satuan ?? item.harga ?? item.book?.harga ?? 0);
                      return (
                        <div key={item.id || idx} className="p-3 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-semibold text-[#1f1f1f]">{item.book?.judul || 'Buku'}</p>
                            <p className="text-textGray">
                              {qty} × {formatRupiah(price)}
                            </p>
                          </div>
                          <p className="font-semibold">{formatRupiah(qty * price)}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Total & Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-border">
                <div>
                  <span className="text-xs text-textGray">Total Tagihan</span>
                  <p className="font-serif-custom text-lg font-semibold text-purpleDark">
                    {formatRupiah(payment.gross_amount)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-[3px] border border-border text-xs font-semibold text-textGray hover:bg-[#fafafa] cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}