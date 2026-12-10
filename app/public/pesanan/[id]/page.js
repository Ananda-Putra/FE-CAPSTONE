'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
}

function formatWaktu(val) {
  if (!val) return '-';
  return new Date(val).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusBadge(status) {
  switch (status) {
    case 'menunggu_bayar':
      return {
        label: 'Menunggu Bayar',
        cls: 'border-jingga/40 bg-jingga/10 text-plum',
      };
    case 'dibayar':
    case 'diproses':
    case 'lunas':
      return {
        label: 'Dibayar / Diproses',
        cls: 'border-sukses bg-sukses/10 text-sukses',
      };
    case 'dikirim':
      return {
        label: 'Sedang Dikirim',
        cls: 'border-violet bg-violet/10 text-violet',
      };
    case 'selesai':
      return {
        label: 'Selesai',
        cls: 'border-sukses bg-sukses/10 text-sukses',
      };
    case 'batal':
    case 'kadaluarsa':
      return {
        label: status === 'batal' ? 'Dibatalkan' : 'Kadaluarsa',
        cls: 'border-error bg-error/10 text-error',
      };
    default:
      return { label: status || '-', cls: 'border-garis bg-gading text-plum' };
  }
}

function DetailPesananContent() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const syncPaymentStatus = useCallback(
    async (silent = false) => {
      if (!id) return null;
      if (!silent) {
        setSyncing(true);
        setError('');
      }
      try {
        const res = await apiFetch(`/orders/${id}/sync-payment`, {
          method: 'POST',
        });
        const syncedOrder = res?.data || res?.order || res;
        if (syncedOrder && syncedOrder.id) {
          setOrder(syncedOrder);
          if (!silent && syncedOrder.status !== 'menunggu_bayar') {
            setInfo('Status pembayaran berhasil diperbarui!');
          }
        }
        return syncedOrder;
      } catch (err) {
        if (!silent) {
          setError(err.message || 'Gagal memeriksa status pembayaran.');
        }
        return null;
      } finally {
        if (!silent) setSyncing(false);
      }
    },
    [id]
  );

  const loadOrder = useCallback(
    async (autoSyncIfPending = false) => {
      if (!id) return;
      setLoading(true);
      setError('');
      try {
        const res = await apiFetch(`/orders/${id}`);
        const currentOrder = res?.order || res?.data || res;
        setOrder(currentOrder);

        if (autoSyncIfPending && currentOrder?.status === 'menunggu_bayar') {
          await syncPaymentStatus(true);
        }
      } catch (err) {
        setError(err.message || 'Gagal memuat detail pesanan.');
      } finally {
        setLoading(false);
      }
    },
    [id, syncPaymentStatus]
  );

  useEffect(() => {
    loadOrder(true);
  }, [loadOrder]);

  function loadSnapScript(clientKey) {
    return new Promise((resolve, reject) => {
      if (typeof window !== 'undefined' && window.snap) {
        resolve(window.snap);
        return;
      }
      const script = document.createElement('script');
      script.src =
        process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ||
        'https://app.sandbox.midtrans.com/snap/snap.js';
      script.setAttribute('data-client-key', clientKey);
      script.onload = () => resolve(window.snap);
      script.onerror = () => reject(new Error('Gagal memuat Midtrans Snap.'));
      document.body.appendChild(script);
    });
  }

  async function handlePayNow() {
    setPaying(true);
    setError('');
    setInfo('');

    try {
      const payData = await apiFetch(`/orders/${id}/pay`, { method: 'POST' });
      const snap = await loadSnapScript(payData.client_key);

      snap.pay(payData.snap_token, {
        onSuccess: async () => {
          await syncPaymentStatus(true);
          setInfo('Pembayaran berhasil dikonfirmasi!');
          setPaying(false);
        },
        onPending: async () => {
          await syncPaymentStatus(true);
          setInfo('Menunggu penyelesaian pembayaran Anda.');
          setPaying(false);
        },
        onError: () => {
          setError('Terjadi kesalahan saat memproses pembayaran.');
          setPaying(false);
        },
        onClose: async () => {
          await syncPaymentStatus(true);
          setPaying(false);
        },
      });
    } catch (err) {
      setError(err.message || 'Gagal memulai pembayaran.');
      setPaying(false);
    }
  }

  async function handleCancelOrder() {
    if (!window.confirm('Batalkan pesanan ini?')) return;
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/orders/${id}/cancel`, { method: 'POST' });
      setInfo('Pesanan berhasil dibatalkan.');
      await loadOrder(false);
    } catch (err) {
      setError(err.message || 'Gagal membatalkan pesanan.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCompleteOrder() {
    if (!window.confirm('Konfirmasi bahwa paket buku sudah diterima?')) return;
    setActionLoading(true);
    setError('');
    try {
      await apiFetch(`/orders/${id}/complete`, { method: 'POST' });
      setInfo('Pesanan selesai. Terima kasih!');
      await loadOrder(false);
    } catch (err) {
      setError(err.message || 'Gagal mengonfirmasi pesanan.');
    } finally {
      setActionLoading(false);
    }
  }

  const badge = order ? getStatusBadge(order.status) : null;
  const isPaidOrMore =
    order && ['dibayar', 'diproses', 'lunas', 'dikirim', 'selesai'].includes(order.status);
  const isShippedOrMore = order && ['dikirim', 'selesai'].includes(order.status);

  return (
    <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
      {error && (
        <div className="min-h-12 mb-6 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
          {error}
        </div>
      )}
      {info && (
        <div className="min-h-12 mb-6 px-4 py-3 rounded-none bg-sukses/10 border border-sukses text-sukses text-xs font-semibold">
          {info}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Memuat status pesanan...</p>
      ) : !order ? null : (
        <>
          <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
            <div>
              <span className="text-magenta text-[0.85rem] font-semibold tracking-[1px] uppercase block mb-1">
                PESANAN BUKU
              </span>
              <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px]">
                {order.kode}
              </h1>
            </div>

            {badge && (
              <span
                className={`border px-3 py-1 text-[0.72rem] font-semibold rounded-full ${badge.cls}`}
              >
                {badge.label}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 items-start">
            {/* Timeline & Alamat */}
            <div className="space-y-5">
              <div className="border border-garis rounded-none p-8 bg-white">
                <div className="space-y-7">
                  <div className="flex gap-4 relative">
                    <div className="w-4 h-4 rounded-full bg-sukses shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-[0.85rem] text-plum">
                        Pesanan dibuat
                      </strong>
                      <span className="text-[0.75rem] text-muted">
                        {formatWaktu(order.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-4 relative">
                    <div
                      className={`w-4 h-4 rounded-full shrink-0 mt-0.5 ${
                        isPaidOrMore ? 'bg-sukses' : 'bg-muted/40'
                      }`}
                    />
                    <div>
                      <strong
                        className={`block text-[0.85rem] ${
                          isPaidOrMore ? 'text-plum' : 'text-muted'
                        }`}
                      >
                        Pembayaran diterima
                      </strong>
                      {order.paid_at && (
                        <span className="text-[0.75rem] text-muted">
                          {formatWaktu(order.paid_at)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-4 relative">
                    <div
                      className={`w-4 h-4 rounded-full shrink-0 mt-0.5 ${
                        isShippedOrMore ? 'bg-sukses' : 'bg-muted/40'
                      }`}
                    />
                    <div>
                      <strong
                        className={`block text-[0.85rem] ${
                          isShippedOrMore ? 'text-plum' : 'text-muted'
                        }`}
                      >
                        Pesanan dikirim
                      </strong>
                      {order.resi && (
                        <span className="text-[0.75rem] text-muted font-semibold">
                          No. Resi: {order.resi}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-10 pt-4 border-t border-garis space-y-2">
                  <div>
                    <span className="text-[0.72rem] text-muted block">Alamat Pengiriman</span>
                    <span className="text-[0.8rem] text-muted font-semibold">
                      {order.penerima} ({order.no_hp}) — {order.alamat_lengkap}
                    </span>
                  </div>
                  {order.status === 'menunggu_bayar' && order.expired_at && (
                    <div>
                      <span className="text-[0.72rem] text-muted block">Batas Pembayaran</span>
                      <span className="text-[0.78rem] text-muted font-semibold">
                        {formatWaktu(order.expired_at)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {order.status === 'menunggu_bayar' && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleCancelOrder}
                    className="inline-flex items-center justify-center border border-garis bg-white text-muted px-6 py-3 rounded-none text-xs font-semibold uppercase hover:bg-gading cursor-pointer min-h-12"
                  >
                    BATALKAN
                  </button>
                )}

                {order.status === 'dikirim' && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleCompleteOrder}
                    className="inline-flex items-center justify-center bg-sukses text-white px-6 py-3 rounded-none text-xs font-semibold uppercase hover:opacity-90 cursor-pointer min-h-12"
                  >
                    PESANAN DITERIMA
                  </button>
                )}

                <Link
                  href="/public/buku"
                  className="inline-flex items-center justify-center border border-garis bg-white text-muted px-6 py-3 rounded-none text-xs font-semibold uppercase hover:bg-gading min-h-12"
                >
                  KEMBALI KE KATALOG
                </Link>
              </div>
            </div>

            {/* Ringkasan & Tombol Bayar Midtrans */}
            <div>
              <div className="border border-garis rounded-none p-7 bg-white">
                <h2 className="text-2xl font-semibold text-plum mb-5">Ringkasan</h2>
                {(order.items || []).map((it) => (
                  <div
                    key={it.id}
                    className="flex justify-between py-2.5 border-b border-garis text-[0.82rem] text-muted gap-3"
                  >
                    <span>
                      {it.book?.judul || 'Buku'} X {it.qty}
                    </span>
                    <strong className="text-plum shrink-0">
                      {formatRupiah(it.subtotal ?? it.harga_satuan * it.qty)}
                    </strong>
                  </div>
                ))}
                <div className="flex justify-between pt-4 text-[0.95rem] font-semibold text-magenta">
                  <span>Total</span>
                  <strong>{formatRupiah(order.total_harga)}</strong>
                </div>

                {order.status === 'menunggu_bayar' && (
                  <div className="mt-6 space-y-2.5">
                    <button
                      type="button"
                      disabled={paying}
                      onClick={handlePayNow}
                      className="inline-flex items-center justify-center w-full bg-jingga hover:bg-jingga disabled:opacity-50 text-white py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                    >
                      {paying ? 'MEMBUKA PEMBAYARAN...' : 'BAYAR SEKARANG (MIDTRANS)'}
                    </button>
                    <button
                      type="button"
                      disabled={syncing}
                      onClick={() => syncPaymentStatus(false)}
                      className="inline-flex items-center justify-center w-full border border-garis hover:bg-gading disabled:opacity-50 text-muted py-2.5 rounded-none text-[0.75rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                    >
                      {syncing ? 'MEMERIKSA STATUS...' : 'CEK STATUS PEMBAYARAN'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function DetailPesananPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
          <p className="text-sm text-muted">Memuat status pesanan...</p>
        </div>
      }
    >
      <DetailPesananContent />
    </Suspense>
  );
}