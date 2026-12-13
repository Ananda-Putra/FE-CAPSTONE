'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import AddressForm from '@/app/components/public/AddressForm';

function getErrorMessage(err, fallback) {
  const firstFieldError = err?.errors ? Object.values(err.errors).flat()[0] : null;
  return firstFieldError || err?.message || fallback;
}

export default function AlamatPage() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null); // null = mode tambah
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/addresses');
      const list = Array.isArray(res) ? res : res?.addresses || res?.data || [];
      setAddresses(list);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat daftar alamat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  function openCreate() {
    setEditingAddress(null);
    setShowModal(true);
  }

  function openEdit(addr) {
    setEditingAddress(addr);
    setShowModal(true);
  }

  function closeModal() {
    if (submitting) return;
    setShowModal(false);
    setEditingAddress(null);
  }

  async function handleSubmit(data) {
    setSubmitting(true);
    setError('');
    try {
      if (editingAddress) {
        await apiFetch(`/addresses/${editingAddress.id}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        setInfo('Alamat berhasil diperbarui.');
      } else {
        await apiFetch('/addresses', {
          method: 'POST',
          body: JSON.stringify(data),
        });
        setInfo('Alamat baru berhasil ditambahkan.');
      }
      await loadAddresses();
      setShowModal(false);
      setEditingAddress(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan alamat.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(addr) {
    if (!window.confirm(`Hapus alamat "${addr.label}"?`)) return;
    setBusyId(addr.id);
    setError('');
    try {
      await apiFetch(`/addresses/${addr.id}`, { method: 'DELETE' });
      setInfo('Alamat berhasil dihapus.');
      await loadAddresses();
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menghapus alamat.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleSetDefault(addr) {
    if (addr.is_default) return;
    setBusyId(addr.id);
    setError('');
    try {
      await apiFetch(`/addresses/${addr.id}/default`, { method: 'PATCH' });
      setInfo('Alamat utama berhasil diubah.');
      await loadAddresses();
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal mengubah alamat utama.'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="max-w-200 mx-auto px-5 pt-10 pb-20">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px] mb-1">Kelola Alamat</h1>
          <p className="text-[0.85rem] text-muted">Atur alamat pengiriman Anda</p>
        </div>
        <Link href="/public/keranjang" className="text-xs font-semibold text-muted hover:text-plum">
          KEMBALI KE CHECKOUT
        </Link>
      </div>

      {error && (
        <div className="min-h-12 mb-5 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
          {error}
        </div>
      )}
      {info && (
        <div className="min-h-12 mb-5 px-4 py-3 rounded-none bg-sukses/10 border border-sukses text-sukses text-xs font-semibold">
          {info}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Memuat alamat...</p>
      ) : (
        <>
          {addresses.length === 0 ? (
            <div className="border border-garis rounded-none p-6 mb-5 text-xs text-muted">
              Belum ada alamat tersimpan.
            </div>
          ) : (
            <div className="space-y-4 mb-5">
              {addresses.map((addr) => (
                <div key={addr.id} className="border border-garis rounded-none p-5 bg-white">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <div className="flex items-center flex-wrap gap-2 mb-1">
                        <strong className="text-[0.9rem] text-plum">{addr.label}</strong>
                        {addr.is_default && (
                          <span className="bg-sukses/20 text-sukses text-[0.7rem] font-semibold px-2 py-0.5 rounded-full">
                            Utama
                          </span>
                        )}
                      </div>
                      <p className="text-[0.82rem] text-plum font-semibold">
                        {addr.penerima} ({addr.no_hp})
                      </p>
                      <p className="text-[0.8rem] text-muted mt-1">
                        {addr.alamat_lengkap}, {addr.kecamatan}, {addr.kota}, {addr.provinsi} {addr.kode_pos}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!addr.is_default && (
                        <button type="button" disabled={busyId === addr.id} onClick={() => handleSetDefault(addr)}
                          className="px-3 py-2 border border-garis rounded-none text-[0.72rem] font-semibold uppercase text-muted hover:bg-gading disabled:opacity-50">
                          JADIKAN UTAMA
                        </button>
                      )}
                      <button type="button" onClick={() => openEdit(addr)}
                        className="px-3 py-2 border border-garis rounded-none text-[0.72rem] font-semibold uppercase text-muted hover:bg-gading">
                        EDIT
                      </button>
                      <button type="button" disabled={busyId === addr.id} onClick={() => handleDelete(addr)}
                        className="px-3 py-2 border border-error text-error rounded-none text-[0.72rem] font-semibold uppercase hover:bg-error/10 disabled:opacity-50">
                        HAPUS
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button type="button" onClick={openCreate}
            className="inline-flex items-center justify-center border border-garis bg-white text-muted px-6 py-3.5 rounded-none text-[0.8rem] font-semibold tracking-[0.5px] uppercase hover:bg-gading cursor-pointer min-h-12">
            TAMBAH ALAMAT BARU
          </button>
        </>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="bg-white rounded-none p-6 sm:p-8 w-full max-w-150 max-h-[90vh] overflow-y-auto shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl font-semibold text-plum mb-4">
              {editingAddress ? 'Edit Alamat' : 'Tambah Alamat'}
            </h2>
            <AddressForm
              initialValues={editingAddress || undefined}
              onSubmit={handleSubmit}
              onCancel={closeModal}
              submitting={submitting}
              submitLabel={editingAddress ? 'SIMPAN PERUBAHAN' : 'SIMPAN'}
            />
          </div>
        </div>
      )}
    </div>
  );
}