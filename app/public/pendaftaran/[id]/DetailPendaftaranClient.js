'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
}

function formatWaktu(val) {
  if (!val) return '-';
  return new Date(val).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTanggal(val) {
  if (!val) return '-';
  return new Date(val).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function DetailPendaftaranClient({ id }) {
  const [reg, setReg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const loadRegistration = useCallback(async () => {
    if (!id) return null;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/registrations/${id}`);
      const data = res?.registration || res;
      setReg(data);
      return data;
    } catch (err) {
      setError(err.message || 'Gagal memuat data pendaftaran.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRegistration();
  }, [loadRegistration]);

  const syncPaymentStatus = useCallback(
    async (silent = false) => {
      if (!id) return null;
      if (!silent) {
        setSyncing(true);
        setError('');
        setInfo('');
      }

      try {
        const res = await apiFetch(`/registrations/${id}/sync-payment`, {
          method: 'POST',
        });
        const updated = res?.registration || res?.data || res;
        if (updated?.id) {
          setReg(updated);
          if (updated.status === 'lunas') {
            setInfo('Pembayaran berhasil dikonfirmasi!');
          } else if (!silent) {
            setInfo(
              'Pembayaran belum tercatat lunas di Midtrans. Jika baru saja membayar, tunggu beberapa detik lalu cek kembali.'
            );
          }
          return updated;
        }
        return null;
      } catch (err) {
        // Fallback jika endpoint sync-payment belum dipasang dan hanya memakai webhook
        try {
          const fallback = await apiFetch(`/registrations/${id}`);
          const regData = fallback?.registration || fallback;
          setReg(regData);
          if (regData?.status === 'lunas') {
            setInfo('Pembayaran berhasil dikonfirmasi!');
          } else if (!silent) {
            setError(err.message || 'Status pembayaran masih menunggu konfirmasi.');
          }
          return regData;
        } catch {
          if (!silent) {
            setError(err.message || 'Gagal memeriksa status pembayaran.');
          }
          return null;
        }
      } finally {
        if (!silent) setSyncing(false);
      }
    },
    [id]
  );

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
      const payData = await apiFetch(`/registrations/${id}/pay`, { method: 'POST' });
      const snap = await loadSnapScript(payData.client_key);

      snap.pay(payData.snap_token, {
        onSuccess: async () => {
          setPaying(false);
          setInfo('Memverifikasi pembayaran dengan Midtrans...');
          const updated = await syncPaymentStatus(true);

          if (updated?.status !== 'lunas') {
            let attempts = 0;
            const interval = setInterval(async () => {
              attempts += 1;
              const check = await syncPaymentStatus(true);
              if (check?.status === 'lunas' || attempts >= 5) {
                clearInterval(interval);
              }
            }, 2000);
          }
        },
        onPending: async () => {
          setPaying(false);
          setInfo('Menunggu penyelesaian pembayaran Anda.');
          await syncPaymentStatus(true);
        },
        onError: () => {
          setPaying(false);
          setError('Terjadi kesalahan saat memproses pembayaran.');
        },
        onClose: async () => {
          setPaying(false);
          await syncPaymentStatus(true);
        },
      });
    } catch (err) {
      setPaying(false);
      setError(err.message || 'Gagal memulai pembayaran.');
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
      {error && (
        <div className="min-h-12 max-w-175 mx-auto mb-6 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
          {error}
        </div>
      )}
      {info && (
        <div className="min-h-12 max-w-175 mx-auto mb-6 px-4 py-3 rounded-none bg-sukses/10 border border-sukses text-sukses text-xs font-semibold">
          {info}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted text-center">Memuat data pendaftaran...</p>
      ) : !reg ? null : reg.status === 'lunas' ? (
        <>
          <div className="max-w-175 mx-auto mb-6 border border-sukses bg-sukses/10 rounded-none p-4 flex items-center gap-3 text-sukses">
            <span className="text-lg font-semibold">✔</span>
            <div>
              <strong className="block text-[0.85rem]">Pembayaran Berhasil</strong>
              <span className="text-[0.78rem]">
                Pembayaran kamu sudah resmi, simpan kartu bukti pembayaran ini sebagai bukti
              </span>
            </div>
          </div>

          <div className="max-w-175 mx-auto border border-garis rounded-none p-7 bg-white">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[1.1rem] font-semibold text-plum">INTAN MUTIA</h2>
                <span className="text-magenta text-[0.75rem] font-semibold uppercase">
                  BUKTI PEMBAYARAN RESMI
                </span>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center bg-plum hover:bg-magenta text-white px-4 py-2 rounded-none text-xs font-semibold uppercase tracking-wider cursor-pointer print:hidden min-h-12"
              >
                CETAK KARTU
              </button>
            </div>

            <div className="bg-violet/10 rounded-none p-6 my-5">
              <span className="text-[0.65rem] font-semibold text-magenta tracking-[1px] uppercase">
                KARTU PESERTA · {reg.event?.judul || 'EVENT'}
              </span>
              <h1 className="text-[1.6rem] font-semibold text-plum my-1.5">
                {reg.kode}
              </h1>
              <strong className="block text-[0.9rem] text-plum">{reg.nama_lengkap}</strong>
              <span className="text-[0.78rem] text-muted block mb-3">
                {reg.subject?.nama || '-'} · Jenjang {reg.jenjang}
              </span>
              <p className="text-[0.75rem] text-muted leading-relaxed">
                {reg.event?.judul}
                <br />
                {formatTanggal(reg.event?.tanggal_event)}
                {reg.event?.lokasi ? ` | ${reg.event.lokasi}` : ''}
              </p>
            </div>

            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Nama Lengkap Peserta</span>
              <strong className="text-plum font-semibold">{reg.nama_lengkap}</strong>
            </div>
            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Asal Sekolah</span>
              <strong className="text-plum font-semibold">{reg.asal_sekolah}</strong>
            </div>
            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Nama Orang Tua / Wali</span>
              <strong className="text-plum font-semibold">{reg.nama_orang_tua}</strong>
            </div>
            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Jenjang</span>
              <strong className="text-plum font-semibold">{reg.jenjang}</strong>
            </div>
            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Pelajaran</span>
              <strong className="text-plum font-semibold">{reg.subject?.nama || '-'}</strong>
            </div>
            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">WhatsApp Orang Tua / Wali</span>
              <strong className="text-plum font-semibold">{reg.no_whatsapp}</strong>
            </div>

            <div className="flex justify-between py-3 mt-3 text-base">
              <span className="text-muted">Total dibayar</span>
              <strong className="text-magenta text-[1.2rem] font-semibold">
                {formatRupiah(reg.event?.harga)}
              </strong>
            </div>

            <div className="bg-violet/10 rounded-none p-3 mt-6 flex items-center justify-between gap-3 text-[0.78rem] text-plum print:hidden">
              <span>ℹ Bukti pembayaran otomatis tersimpan di profil.</span>
              <Link href="/public/profil" className="font-semibold underline shrink-0">
                Lihat Profil &rarr;
              </Link>
            </div>
          </div>
        </>
      ) : (
        <>
          {reg.status === 'menunggu_bayar' && (
            <div className="max-w-175 mx-auto mb-10 flex justify-between relative">
              <div className="absolute top-1/2 left-0 right-0 h-0.75 bg-sukses -translate-y-1/2 z-1" />
              <span className="relative z-2 bg-white px-2 text-xs font-semibold text-sukses">
                01. Isi Formulir
              </span>
              <span className="relative z-2 bg-white px-2 text-xs font-semibold text-sukses">
                02. Konfirmasi Data
              </span>
              <span className="relative z-2 bg-white px-2 text-xs font-semibold text-magenta">
                03. Pembayaran
              </span>
            </div>
          )}

          <div className="max-w-200 mx-auto mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-magenta text-[0.8rem] font-semibold uppercase tracking-wider block mb-1">
                PENDAFTARAN EVENT · {reg.kode}
              </span>
              <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px]">
                Selesaikan Pembayaran
              </h1>
            </div>

            <span
              className={`border px-3 py-1 text-[0.72rem] font-semibold rounded-full uppercase ${
                reg.status === 'menunggu_bayar'
                  ? 'border-jingga/40 bg-jingga/10 text-plum'
                  : 'border-error bg-error/10 text-error'
              }`}
            >
              {reg.status === 'menunggu_bayar' ? 'Menunggu Bayar' : reg.status}
            </span>
          </div>

          <div className="max-w-200 mx-auto border border-garis rounded-none p-7 bg-white">
            <div className="text-magenta text-[0.85rem] font-semibold tracking-[0.5px] uppercase border-b border-garis pb-3 mb-4">
              {reg.event?.judul}
            </div>

            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Kode Pendaftaran</span>
              <strong className="text-plum font-semibold">{reg.kode}</strong>
            </div>
            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Nama Lengkap Peserta</span>
              <strong className="text-plum font-semibold">{reg.nama_lengkap}</strong>
            </div>
            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Jenjang & Pelajaran</span>
              <strong className="text-plum font-semibold">
                {reg.jenjang} · {reg.subject?.nama || '-'}
              </strong>
            </div>
            <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
              <span className="text-muted">Asal Sekolah</span>
              <strong className="text-plum font-semibold">{reg.asal_sekolah}</strong>
            </div>
            {reg.status === 'menunggu_bayar' && reg.expired_at && (
              <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                <span className="text-muted">Batas Pembayaran</span>
                <strong className="text-plum font-semibold">{formatWaktu(reg.expired_at)}</strong>
              </div>
            )}

            <div className="flex justify-between py-3 mt-3 text-base">
              <span className="text-muted">Total Pembayaran</span>
              <strong className="text-magenta text-[1.2rem] font-semibold">
                {formatRupiah(reg.event?.harga)}
              </strong>
            </div>

            {reg.status === 'menunggu_bayar' ? (
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={paying || syncing}
                  onClick={handlePayNow}
                  className="inline-flex items-center justify-center flex-1 bg-jingga hover:bg-jingga disabled:opacity-50 text-white py-3.5 px-5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                >
                  {paying ? 'MEMBUKA PEMBAYARAN...' : 'BAYAR SEKARANG (MIDTRANS)'}
                </button>

                <button
                  type="button"
                  disabled={paying || syncing}
                  onClick={() => syncPaymentStatus(false)}
                  className="inline-flex items-center justify-center sm:w-auto border border-plum text-plum hover:bg-violet/10 disabled:opacity-50 py-3.5 px-5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                >
                  {syncing ? 'MEMERIKSA...' : 'SAYA SUDAH BAYAR · CEK STATUS'}
                </button>
              </div>
            ) : (
              <div className="mt-6">
                <Link
                  href={`/public/event/${reg.event?.slug || ''}`}
                  className="inline-flex items-center justify-center bg-plum text-white px-6 py-3 rounded-none text-xs font-semibold uppercase tracking-wider min-h-12"
                >
                  DAFTAR ULANG EVENT
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}