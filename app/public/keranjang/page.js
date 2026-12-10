'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';

const LETTERS_ONLY_REGEX = /^[A-Za-z\s]+$/;
const PHONE_REGEX = /^[0-9]{10,15}$/;
const POSTAL_REGEX = /^[0-9]{5}$/;

const EMPTY_ADDR_FORM = {
  label: 'Rumah',
  penerima: '',
  no_hp: '',
  provinsi: '',
  kota: '',
  kecamatan: '',
  kode_pos: '',
  alamat_lengkap: '',
  is_default: false,
};

function formatRupiah(val) {
  return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
}

function sanitizeLetters(val) {
  return val.replace(/[^A-Za-z\s]/g, '');
}

function sanitizeDigits(val, maxLen) {
  return val.replace(/\D/g, '').slice(0, maxLen);
}

function normalizeSpaces(val) {
  return val.replace(/\s+/g, ' ').trim();
}

function getErrorMessage(err, fallback) {
  const firstFieldError = err?.errors ? Object.values(err.errors).flat()[0] : null;
  return firstFieldError || err?.message || fallback;
}

function validateAddress(addr) {
  if (!LETTERS_ONLY_REGEX.test(addr.penerima)) {
    return 'Nama penerima hanya boleh berisi huruf dan spasi.';
  }
  if (!PHONE_REGEX.test(addr.no_hp)) {
    return 'No. telepon hanya boleh berisi angka (10–15 digit).';
  }
  if (!LETTERS_ONLY_REGEX.test(addr.provinsi)) {
    return 'Provinsi hanya boleh berisi huruf dan spasi.';
  }
  if (!LETTERS_ONLY_REGEX.test(addr.kota)) {
    return 'Kota/Kabupaten hanya boleh berisi huruf dan spasi.';
  }
  if (!LETTERS_ONLY_REGEX.test(addr.kecamatan)) {
    return 'Kecamatan hanya boleh berisi huruf dan spasi.';
  }
  if (!POSTAL_REGEX.test(addr.kode_pos)) {
    return 'Kode pos harus berisi tepat 5 digit angka.';
  }
  if (!addr.alamat_lengkap) {
    return 'Alamat lengkap wajib diisi.';
  }
  return null;
}

function KeranjangCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const isDirectMode = searchParams.get('mode') === 'direct' && Boolean(searchParams.get('slug'));
  const directSlug = searchParams.get('slug') || '';
  const directQtyParam = Math.max(1, Number(searchParams.get('qty') || 1));

  // step: 'cart' | 'address' | 'review'
  const [step, setStep] = useState(isDirectMode ? 'address' : 'cart');

  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [directItem, setDirectItem] = useState(null);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState(null);
  const [submittingCheckout, setSubmittingCheckout] = useState(false);
  const [error, setError] = useState('');

  // Modal Tambah Alamat
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addrError, setAddrError] = useState('');
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR_FORM);

  const loadAddresses = useCallback(async () => {
    try {
      const res = await apiFetch('/addresses');
      const list = Array.isArray(res) ? res : res?.addresses || res?.data || [];
      setAddresses(list);
      if (list.length > 0) {
        const utama = list.find((a) => a.is_default) || list[0];
        setSelectedAddressId((prev) => prev || utama.id);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat daftar alamat.'));
    }
  }, []);

  const loadCart = useCallback(async (selectAllOnInit = false) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setLoading(false);
      setError('Silakan login terlebih dahulu untuk melihat keranjang buku.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/cart');
      const list = data?.items || [];
      setItems(list);

      if (selectAllOnInit) {
        setSelectedIds(list.filter((it) => Number(it.stok) > 0).map((it) => it.id));
      } else {
        setSelectedIds((prev) =>
          prev.filter((id) => list.some((it) => it.id === id && Number(it.stok) > 0))
        );
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat keranjang.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDirectCheckout = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setLoading(false);
      setError('Silakan login terlebih dahulu untuk membeli buku.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const [bookRes] = await Promise.all([
        apiFetch(`/books/${encodeURIComponent(directSlug)}`),
        loadAddresses(),
      ]);

      const book = bookRes?.book || bookRes;
      if (!book || Number(book.stok) <= 0) {
        setError('Buku tidak tersedia atau stok habis.');
        setDirectItem(null);
      } else {
        const clampedQty = Math.min(Number(book.stok), directQtyParam);
        const harga = Number(book.harga || 0);
        setDirectItem({
          id: `direct-${book.id}`,
          book_id: book.id,
          judul: book.judul,
          harga,
          stok: Number(book.stok),
          qty: clampedQty,
          subtotal: harga * clampedQty,
          cover_url: book.cover_url,
        });
        setStep('address');
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat data buku untuk checkout.'));
    } finally {
      setLoading(false);
    }
  }, [directSlug, directQtyParam, loadAddresses]);

  useEffect(() => {
    if (isDirectMode) {
      loadDirectCheckout();
    } else {
      setStep('cart');
      loadCart(true);
    }
  }, [isDirectMode, loadDirectCheckout, loadCart]);

  // Daftar item yang aktif untuk Ringkasan & Checkout
  const selectableItems = useMemo(
    () => items.filter((it) => Number(it.stok) > 0),
    [items]
  );

  const isAllSelected =
    selectableItems.length > 0 &&
    selectableItems.every((it) => selectedIds.includes(it.id));

  const selectedCartItems = useMemo(
    () => items.filter((it) => selectedIds.includes(it.id)),
    [items, selectedIds]
  );

  const activeCheckoutItems = useMemo(() => {
    if (isDirectMode) {
      return directItem ? [directItem] : [];
    }
    return selectedCartItems;
  }, [isDirectMode, directItem, selectedCartItems]);

  const activeTotalHarga = useMemo(
    () =>
      activeCheckoutItems.reduce(
        (sum, it) => sum + Number(it.subtotal ?? Number(it.harga || 0) * Number(it.qty || 1)),
        0
      ),
    [activeCheckoutItems]
  );

  function toggleSelectAll() {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableItems.map((it) => it.id));
    }
  }

  function toggleSelectItem(item) {
    if (Number(item.stok) <= 0) return;
    setSelectedIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
  }

  function openAddressModal() {
    setAddrError('');
    setShowAddressModal(true);
  }

  function closeAddressModal() {
    if (savingAddress) return;
    setAddrError('');
    setShowAddressModal(false);
  }

  function updateAddrField(field, value) {
    setAddrForm((prev) => ({ ...prev, [field]: value }));
    if (addrError) setAddrError('');
  }

  async function handleUpdateQty(item, newQty) {
    if (newQty < 1) {
      return handleRemoveItem(item.id);
    }
    setBusyItemId(item.id);
    setError('');
    try {
      await apiFetch(`/cart/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ qty: newQty }),
      });
      await loadCart(false);
      window.dispatchEvent(new Event('cart-updated'));
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal mengubah jumlah buku.'));
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleRemoveItem(itemId) {
    setBusyItemId(itemId);
    setError('');
    try {
      await apiFetch(`/cart/${itemId}`, { method: 'DELETE' });
      setSelectedIds((prev) => prev.filter((id) => id !== itemId));
      await loadCart(false);
      window.dispatchEvent(new Event('cart-updated'));
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menghapus item.'));
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleEmptyCart() {
    if (!window.confirm('Kosongkan semua buku di keranjang?')) return;
    setLoading(true);
    try {
      await Promise.all(items.map((it) => apiFetch(`/cart/${it.id}`, { method: 'DELETE' })));
      setSelectedIds([]);
      await loadCart(false);
      window.dispatchEvent(new Event('cart-updated'));
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal mengosongkan keranjang.'));
      setLoading(false);
    }
  }

  async function goToAddressStep() {
    if (selectedCartItems.length === 0) {
      setError('Pilih minimal 1 buku di keranjang untuk checkout.');
      return;
    }
    setError('');
    await loadAddresses();
    setStep('address');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleBackFromStepper() {
    if (step === 'review') {
      setStep('address');
      return;
    }
    if (isDirectMode) {
      router.push(`/public/buku/${encodeURIComponent(directSlug)}`);
    } else {
      setStep('cart');
    }
  }

  async function handleCreateAddress(e) {
    e.preventDefault();
    setAddrError('');

    const cleaned = {
      ...addrForm,
      penerima: normalizeSpaces(addrForm.penerima),
      no_hp: addrForm.no_hp.trim(),
      provinsi: normalizeSpaces(addrForm.provinsi),
      kota: normalizeSpaces(addrForm.kota),
      kecamatan: normalizeSpaces(addrForm.kecamatan),
      kode_pos: addrForm.kode_pos.trim(),
      alamat_lengkap: addrForm.alamat_lengkap.trim(),
    };

    const validationError = validateAddress(cleaned);
    if (validationError) {
      setAddrError(validationError);
      return;
    }

    setSavingAddress(true);
    try {
      const res = await apiFetch('/addresses', {
        method: 'POST',
        body: JSON.stringify(cleaned),
      });
      const created = res?.address || res;
      await loadAddresses();
      if (created?.id) setSelectedAddressId(created.id);
      setShowAddressModal(false);
      setAddrError('');
      setAddrForm(EMPTY_ADDR_FORM);
    } catch (err) {
      setAddrError(getErrorMessage(err, 'Gagal menyimpan alamat baru.'));
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleCheckoutSubmit() {
    if (!selectedAddressId) {
      setError('Pilih alamat pengiriman terlebih dahulu.');
      return;
    }
    if (activeCheckoutItems.length === 0) {
      setError('Tidak ada buku yang dipilih untuk di-checkout.');
      return;
    }

    setSubmittingCheckout(true);
    setError('');

    try {
      const payload = isDirectMode
        ? {
            address_id: selectedAddressId,
            book_id: directItem.book_id,
            qty: directItem.qty,
          }
        : {
            address_id: selectedAddressId,
            cart_item_ids: selectedIds,
          };

      const res = await apiFetch('/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const order = res?.order || res;

      if (!isDirectMode) {
        window.dispatchEvent(new Event('cart-updated'));
      }

      router.push(`/public/pesanan/${order.id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal membuat pesanan.'));
      setSubmittingCheckout(false);
    }
  }

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

  return (
    <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
      {/* Stepper Bar (Untuk Alamat & Tinjau Pesanan) */}
      {(step === 'address' || step === 'review') && (
        <div className="mb-8">
          <button
            type="button"
            onClick={handleBackFromStepper}
            className="w-12 h-12 rounded-full bg-garis hover:bg-garis flex items-center justify-center mb-6 text-muted cursor-pointer"
          >
            &#x2190;
          </button>

          <div className="max-w-175 mx-auto mb-10 flex justify-around relative">
            <div className="absolute top-1/2 left-0 right-0 h-0.75 bg-garis -translate-y-1/2 z-1" />
            <div
              className="absolute top-1/2 left-0 h-0.75 bg-sukses -translate-y-1/2 z-1 transition-all duration-300"
              style={{ width: step === 'review' ? '100%' : '0%' }}
            />
            <span
              className={`relative z-2 bg-white px-2 text-xs font-semibold ${
                step === 'address' ? 'text-magenta' : 'text-sukses'
              }`}
            >
              1. Alamat
            </span>
            <span
              className={`relative z-2 bg-white px-2 text-xs font-semibold ${
                step === 'review' ? 'text-magenta' : 'text-muted'
              }`}
            >
              02. Tinjau Pesanan
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="min-h-12 mb-6 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
          {error}
        </div>
      )}

      {/* STEP 0: KERANJANG BUKU */}
      {step === 'cart' && !isDirectMode && (
        <>
          <div className="mb-9">
            <span className="text-magenta text-[0.85rem] font-semibold tracking-[1px] block mb-1.5">
              Keranjang
            </span>
            <h1 className="text-[2.2rem] font-semibold text-plum tracking-[-0.5px]">
              Keranjang Buku
            </h1>
          </div>

          {loading ? (
            <p className="text-sm text-muted">Memuat keranjang...</p>
          ) : items.length === 0 ? (
            <div className="border border-garis rounded-none p-12 text-center">
              <p className="text-sm text-muted mb-4">Keranjang buku kamu masih kosong.</p>
              <Link
                href="/public/buku"
                className="inline-flex items-center justify-center bg-plum text-white px-6 py-3 rounded-none text-xs font-semibold uppercase tracking-wider min-h-12"
              >
                Lihat Koleksi Buku
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 items-start">
              <div>
                {/* Bar Pilih Semua */}
                <div className="border border-garis rounded-none px-5 py-3.5 mb-4 flex items-center justify-between bg-white">
                  <label className="flex items-center gap-3 text-xs font-semibold text-plum cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 accent-magenta cursor-pointer"
                    />
                    <span>
                      Pilih Semua ({selectedCartItems.length}/{selectableItems.length})
                    </span>
                  </label>
                </div>

                <div className="space-y-4">
                  {items.map((item) => {
                    const outOfStock = Number(item.stok) <= 0;
                    const isChecked = selectedIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`rounded-none px-5 py-4 flex items-center gap-4 bg-white transition-colors ${
                          isChecked
                            ? 'border-2 border-magenta'
                            : 'border border-garis'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={outOfStock}
                          checked={isChecked}
                          onChange={() => toggleSelectItem(item)}
                          className="w-4 h-4 accent-magenta shrink-0 cursor-pointer disabled:opacity-40"
                        />

                        {item.cover_url ? (
                          <img
                            src={item.cover_url}
                            alt={item.judul}
                            className="w-12.5 h-16.25 object-contain shrink-0"
                          />
                        ) : (
                          <div className="w-12.5 h-16.25 bg-violet/10 rounded-none flex items-center justify-center text-[10px] font-semibold text-plum text-center p-1 shrink-0">
                            BUKU
                          </div>
                        )}

                        <div className="grow min-w-0">
                          <strong className="text-[0.85rem] block text-plum truncate">
                            {item.judul}
                          </strong>
                          <span className="text-[0.72rem] text-muted block mb-1">
                            Stok tersedia: {item.stok}
                          </span>
                          <strong className="text-[0.82rem] text-magenta">
                            Rp. {Number(item.harga).toLocaleString('id-ID')}
                          </strong>
                        </div>

                        <div className="flex items-center border border-garis rounded-none scale-90">
                          <button
                            type="button"
                            disabled={busyItemId === item.id}
                            onClick={() => handleUpdateQty(item, item.qty - 1)}
                            className="w-12 h-12 text-base cursor-pointer disabled:opacity-40"
                          >
                            -
                          </button>
                          <input
                            type="text"
                            value={item.qty}
                            readOnly
                            className="w-9 text-center font-semibold text-sm focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={busyItemId === item.id || item.qty >= item.stok}
                            onClick={() => handleUpdateQty(item, item.qty + 1)}
                            className="w-12 h-12 text-base cursor-pointer disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={busyItemId === item.id}
                          onClick={() => handleRemoveItem(item.id)}
                          className="border border-garis hover:bg-gading w-12 h-12 rounded-none flex items-center justify-center text-muted shrink-0 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleEmptyCart}
                  className="inline-flex items-center justify-center mt-4 border border-garis bg-white text-muted px-6 py-3.5 rounded-none text-[0.78rem] font-semibold tracking-[0.5px] uppercase hover:bg-gading cursor-pointer min-h-12"
                >
                  KOSONGKAN KERANJANG
                </button>
              </div>

              {/* Ringkasan */}
              <div className="border border-garis rounded-none p-7 bg-white">
                <h2 className="text-2xl font-semibold text-plum mb-5">Ringkasan</h2>
                {selectedCartItems.length === 0 ? (
                  <p className="text-xs text-muted py-3 border-b border-garis">
                    Belum ada buku yang dipilih.
                  </p>
                ) : (
                  <div>
                    {selectedCartItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between py-2.5 border-b border-garis text-[0.82rem] text-muted gap-3"
                      >
                        <span>
                          {item.judul} X {item.qty}
                        </span>
                        <strong className="text-plum shrink-0">
                          {formatRupiah(item.subtotal)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex justify-between pt-4 text-[0.95rem] font-semibold text-magenta">
                  <span>Total</span>
                  <strong>{formatRupiah(activeTotalHarga)}</strong>
                </div>
                <button
                  type="button"
                  disabled={selectedCartItems.length === 0}
                  onClick={goToAddressStep}
                  className="inline-flex items-center justify-center mt-6 w-full bg-jingga hover:bg-jingga disabled:opacity-40 text-white py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                >
                  CHECKOUT ({selectedCartItems.length})
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* STEP 1: ALAMAT PENGIRIMAN */}
      {step === 'address' && (
        <>
          <div className="mb-6">
            <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px] mb-1">
              Alamat Pengiriman
            </h1>
            <p className="text-[0.85rem] text-muted">
              Pastikan isi data penerima dengan benar
            </p>
          </div>

          {loading ? (
            <p className="text-sm text-muted">Memuat data checkout...</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 items-start">
              <div>
                {addresses.length === 0 ? (
                  <div className="border border-garis rounded-none p-6 mb-5 text-xs text-muted">
                    Belum ada alamat tersimpan. Tambahkan alamat pengiriman terlebih dahulu.
                  </div>
                ) : (
                  <div className="space-y-4 mb-5">
                    {addresses.map((addr) => {
                      const selected = addr.id === selectedAddressId;
                      return (
                        <div
                          key={addr.id}
                          onClick={() => setSelectedAddressId(addr.id)}
                          className={`rounded-none p-5 flex items-center gap-4 cursor-pointer transition-colors ${
                            selected
                              ? 'border-2 border-magenta bg-white'
                              : 'border border-garis bg-white hover:border-garis'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              selected ? 'border-magenta' : 'border-garis'
                            }`}
                          >
                            {selected && <div className="w-2 h-2 rounded-full bg-magenta" />}
                          </div>
                          <div>
                            <div className="flex items-center flex-wrap gap-2">
                              <strong className="text-[0.9rem] text-plum">
                                {addr.penerima}
                              </strong>
                              {addr.is_default && (
                                <span className="bg-sukses/20 text-sukses text-[0.7rem] font-semibold px-2 py-0.5 rounded-full">
                                  Utama
                                </span>
                              )}
                            </div>
                            <p className="text-[0.82rem] text-muted mt-1">
                              {addr.alamat_lengkap}, {addr.kecamatan}, {addr.kota}, {addr.provinsi}{' '}
                              {addr.kode_pos} · {addr.no_hp}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={openAddressModal}
                  className="inline-flex items-center justify-center border border-garis bg-white text-muted px-6 py-3.5 rounded-none text-[0.8rem] font-semibold tracking-[0.5px] uppercase hover:bg-gading mb-5 cursor-pointer min-h-12"
                >
                  TAMBAH ALAMAT BARU
                </button>

                <button
                  type="button"
                  disabled={!selectedAddressId || activeCheckoutItems.length === 0}
                  onClick={() => {
                    setStep('review');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center justify-center w-full bg-jingga hover:bg-jingga disabled:opacity-40 text-white py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                >
                  LANJUT PENGIRIMAN
                </button>
              </div>

              {/* Ringkasan */}
              <div className="border border-garis rounded-none p-7 bg-white">
                <h2 className="text-2xl font-semibold text-plum mb-5">Ringkasan</h2>
                {activeCheckoutItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between py-2.5 border-b border-garis text-[0.82rem] text-muted gap-3"
                  >
                    <span>
                      {item.judul} X {item.qty}
                    </span>
                    <strong className="text-plum shrink-0">
                      {formatRupiah(item.subtotal)}
                    </strong>
                  </div>
                ))}
                <div className="flex justify-between pt-4 text-[0.95rem] font-semibold text-magenta">
                  <span>Total</span>
                  <strong>{formatRupiah(activeTotalHarga)}</strong>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* STEP 2: TINJAU PESANAN */}
      {step === 'review' && (
        <>
          <div className="mb-6">
            <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px]">
              Tinjau Pesanan
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 items-start">
            <div>
              <div className="border border-garis rounded-none p-7 bg-white">
                <span className="text-[0.72rem] font-semibold text-magenta uppercase tracking-[0.5px]">
                  DIKIRIM KE
                </span>
                <h4 className="text-[0.95rem] font-semibold text-plum mt-1.5">
                  {selectedAddress?.penerima} · {selectedAddress?.no_hp}
                </h4>
                <p className="text-[0.82rem] text-muted mt-1">
                  {selectedAddress?.alamat_lengkap}, {selectedAddress?.kecamatan},{' '}
                  {selectedAddress?.kota}, {selectedAddress?.provinsi} {selectedAddress?.kode_pos}
                </p>
              </div>

              <button
                type="button"
                disabled={submittingCheckout}
                onClick={handleCheckoutSubmit}
                className="inline-flex items-center justify-center mt-6 w-full bg-jingga hover:bg-jingga disabled:opacity-50 text-white py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
              >
                {submittingCheckout ? 'MEMPROSES PESANAN...' : 'BUAT PESANAN'}
              </button>
            </div>

            <div className="border border-garis rounded-none p-7 bg-white">
              <h2 className="text-2xl font-semibold text-plum mb-5">Ringkasan</h2>
              {activeCheckoutItems.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between py-2.5 border-b border-garis text-[0.82rem] text-muted gap-3"
                >
                  <span>
                    {item.judul} X {item.qty}
                  </span>
                  <strong className="text-plum shrink-0">{formatRupiah(item.subtotal)}</strong>
                </div>
              ))}
              <div className="flex justify-between pt-4 text-[0.95rem] font-semibold text-magenta">
                <span>Total</span>
                <strong>{formatRupiah(activeTotalHarga)}</strong>
              </div>
            </div>
          </div>
        </>
      )}

      {/* MODAL TAMBAH ALAMAT BARU */}
      {showAddressModal && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={closeAddressModal}
        >
          <div
            className="bg-white rounded-none p-6 sm:p-8 w-full max-w-150 max-h-[90vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-semibold text-plum mb-4">Tambah Alamat</h2>

            {addrError && (
              <div
                role="alert"
                className="min-h-12 mb-4 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold"
              >
                {addrError}
              </div>
            )}

            <form onSubmit={handleCreateAddress} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Nama Penerima *
                  </label>
                  <input
                    type="text"
                    required
                    value={addrForm.penerima}
                    onChange={(e) => updateAddrField('penerima', sanitizeLetters(e.target.value))}
                    className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Telepon *</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={15}
                    required
                    placeholder="10–15 digit angka"
                    value={addrForm.no_hp}
                    onChange={(e) => updateAddrField('no_hp', sanitizeDigits(e.target.value, 15))}
                    className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Provinsi *</label>
                  <input
                    type="text"
                    required
                    value={addrForm.provinsi}
                    onChange={(e) => updateAddrField('provinsi', sanitizeLetters(e.target.value))}
                    className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Kota *</label>
                  <input
                    type="text"
                    required
                    value={addrForm.kota}
                    onChange={(e) => updateAddrField('kota', sanitizeLetters(e.target.value))}
                    className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Kecamatan *</label>
                  <input
                    type="text"
                    required
                    value={addrForm.kecamatan}
                    onChange={(e) => updateAddrField('kecamatan', sanitizeLetters(e.target.value))}
                    className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Kode Pos *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    required
                    placeholder="5 digit angka"
                    value={addrForm.kode_pos}
                    onChange={(e) => updateAddrField('kode_pos', sanitizeDigits(e.target.value, 5))}
                    className="min-h-12 w-full px-3 py-2.5 border border-garis rounded-none text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Alamat Lengkap *
                </label>
                <textarea
                  rows={2}
                  required
                  value={addrForm.alamat_lengkap}
                  onChange={(e) => updateAddrField('alamat_lengkap', e.target.value)}
                  className="min-h-12 w-full px-3 py-2 border border-garis rounded-none text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-muted pt-1">
                <input
                  type="checkbox"
                  checked={addrForm.is_default}
                  onChange={(e) => updateAddrField('is_default', e.target.checked)}
                />
                Jadikan Alamat Utama
              </label>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeAddressModal}
                  className="inline-flex items-center justify-center px-6 py-2.5 border border-garis rounded-none text-xs font-semibold uppercase text-muted cursor-pointer min-h-12"
                >
                  BATAL
                </button>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="inline-flex items-center justify-center px-6 py-2.5 bg-plum text-white rounded-none text-xs font-semibold uppercase cursor-pointer disabled:opacity-50 min-h-12"
                >
                  {savingAddress ? 'MENYIMPAN...' : 'SIMPAN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function KeranjangCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-5 pt-10 pb-20">
          <p className="text-sm text-muted">Memuat halaman...</p>
        </div>
      }
    >
      <KeranjangCheckoutContent />
    </Suspense>
  );
}