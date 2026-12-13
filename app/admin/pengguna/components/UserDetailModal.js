'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
}

function formatTanggal(val) {
  if (!val) return '-';
  return new Date(val).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatWaNumber(hp) {
  if (!hp) return '';
  const digits = String(hp).replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export default function UserDetailModal({ userId, onClose }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setLoading(true);
    setError('');

    apiFetch(`/admin/users/${userId}`)
      .then((data) => {
        if (!active) return;
        setUser(data?.user || data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Gagal memuat detail pengguna.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const registrations = user?.event_registrations || user?.eventRegistrations || [];
  const orders = user?.orders || [];
  const addresses = user?.addresses || [];
  const waClean = user ? formatWaNumber(user.phone) : '';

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
            <p className="text-[11px] font-bold text-pink uppercase">Detail Pengguna</p>
            <h2 className="font-serif-custom text-lg font-semibold wrap-break-word">{user ? user.name : `User #${userId}`}</h2>
          </div>

          <div className="flex items-center gap-3">
            {user?.role && (
              <span
                className={`px-2.5 py-0.5 rounded-[3px] text-[11px] font-body font-semibold uppercase ${
                  user.role === 'admin'
                    ? 'bg-sidebarActive text-purpleDark'
                    : 'bg-[#f3f4f6] text-textGray'
                }`}
              >
                {user.role}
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
            <p className="text-textGray">Memuat detail pengguna...</p>
          ) : error ? (
            <p className="text-red text-xs">{error}</p>
          ) : !user ? null : (
            <>
              {/* Info Akun */}
              <div className="border border-border rounded-[3px] p-3.5 bg-[#fafafa] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-textGray">Email</p>
                  <p className="font-semibold text-[#1f1f1f]">{user.email}</p>
                </div>
                <div>
                  <p className="text-textGray">No. Telepon / WhatsApp</p>
                  {waClean ? (
                    <a
                      href={`https://wa.me/${waClean}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-teal hover:underline"
                    >
                      +{waClean}
                    </a>
                  ) : (
                    <p className="font-semibold text-[#1f1f1f]">-</p>
                  )}
                </div>
                <div>
                  <p className="text-textGray">Tanggal Bergabung</p>
                  <p className="font-semibold text-[#1f1f1f]">{formatTanggal(user.created_at)}</p>
                </div>
                <div>
                  <p className="text-textGray">Total Aktivitas</p>
                  <p className="font-semibold text-[#1f1f1f]">
                    {registrations.length} Pendaftaran Event · {orders.length} Pesanan Buku
                  </p>
                </div>
              </div>

              {/* Alamat Tersimpan */}
              {addresses.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-2">
                    Alamat Tersimpan ({addresses.length})
                  </p>
                  <div className="border border-border rounded-[3px] divide-y divide-[#eee] text-xs">
                    {addresses.map((addr) => (
                      <div key={addr.id} className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#1f1f1f]">
                            {addr.penerima || addr.label || 'Alamat'}
                          </span>
                          {addr.is_default && (
                            <span className="px-1.5 py-0.5 rounded-xs bg-[#e6f6ee] text-teal text-[10px] font-semibold">
                              Utama
                            </span>
                          )}
                        </div>
                        <p className="text-textGray mt-0.5">
                          {addr.alamat_lengkap || addr.alamat || '-'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Riwayat Pendaftaran Event */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-2">
                  Riwayat Pendaftaran Event ({registrations.length})
                </p>
                <div className="border border-border rounded-[3px] divide-y divide-[#eee] text-xs">
                  {registrations.length === 0 ? (
                    <p className="p-3.5 text-textGray">Belum pernah mendaftar event.</p>
                  ) : (
                    registrations.map((reg) => (
                      <div key={reg.id} className="p-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded-xs bg-sidebarActive text-purpleDark text-[11px] font-semibold">
                              {reg.kode}
                            </span>
                            <p className="font-semibold text-[#1f1f1f] truncate">
                              {reg.event?.judul || 'Event'}
                            </p>
                          </div>
                          <p className="text-textGray mt-0.5">
                            {reg.nama_lengkap} · {reg.jenjang}
                            {reg.subject?.nama ? ` · ${reg.subject.nama}` : ''}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-[3px] bg-[#f3f4f6] text-textGray text-[11px] font-semibold uppercase shrink-0">
                          {reg.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Riwayat Pesanan Buku */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-textGray mb-2">
                  Riwayat Pesanan Buku ({orders.length})
                </p>
                <div className="border border-border rounded-[3px] divide-y divide-[#eee] text-xs">
                  {orders.length === 0 ? (
                    <p className="p-3.5 text-textGray">Belum pernah memesan buku.</p>
                  ) : (
                    orders.map((ord) => (
                      <div key={ord.id} className="p-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded-xs bg-sidebarActive text-purpleDark text-[11px] font-semibold">
                              {ord.kode}
                            </span>
                            <p className="font-semibold text-[#1f1f1f]">
                              {formatRupiah(ord.total_harga)}
                            </p>
                          </div>
                          <p className="text-textGray mt-0.5 truncate">
                            {ord.items?.length
                              ? ord.items.map((it) => `${it.book?.judul || 'Buku'} (${it.qty}×)`).join(', ')
                              : formatTanggal(ord.created_at)}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-[3px] bg-[#f3f4f6] text-textGray text-[11px] font-semibold uppercase shrink-0">
                          {ord.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end pt-3 border-t border-border">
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