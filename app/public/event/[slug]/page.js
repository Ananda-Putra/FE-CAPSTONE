'use client';

import { useParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

function formatRupiah(val) {
  if (Number(val || 0) === 0) return 'Gratis';
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
}

function formatTanggal(val) {
  if (!val) return '-';
  return new Date(val).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatRentangTanggal(mulai, selesai) {
  if (!mulai && !selesai) return '-';
  if (mulai && !selesai) return formatTanggal(mulai);
  if (!mulai && selesai) return formatTanggal(selesai);
  const a = formatTanggal(mulai);
  const b = formatTanggal(selesai);
  return a === b ? a : `${a} - ${b}`;
}

function cleanName(value) {
  return value.normalize('NFC').replace(/[^\p{L} ]/gu, '').trimStart();
}

function cleanSchool(value) {
  return value.normalize('NFC').replace(/[^\p{L}0-9 ]/gu, '').trimStart();
}

function DetailEventContent() {
  const { slug } = useParams();
  const router = useRouter();

  // step: 'detail' | 'form' | 'confirm'
  const [step, setStep] = useState('detail');
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    nama_lengkap: '',
    jenjang: 'SD',
    asal_sekolah: '',
    subject_id: '',
    nama_orang_tua: '',
    no_whatsapp: '',
  });

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);

    apiFetch(`/events/${slug}`)
      .then((res) => {
        if (!active) return;
        const ev = res?.event || res;
        setEvent(ev);
        if (ev?.subjects?.length > 0) {
          setForm((prev) => ({
            ...prev,
            subject_id: prev.subject_id || String(ev.subjects[0].id),
          }));
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Event tidak ditemukan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  function handleStartRegistration() {
    setError('');
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setError('Silakan login terlebih dahulu untuk mendaftar event.');
      return;
    }
    setStep('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleGoBack() {
    setError('');
    if (step === 'confirm') setStep('form');
    else if (step === 'form') setStep('detail');
    else router.push('/public/event');
  }

  function handleWhatsAppChange(e) {
    const digits = e.target.value.replace(/\D/g, '');
    if (digits && digits !== '0' && !digits.startsWith('08')) {
      setError('Nomor WhatsApp harus diawali 08.');
      return;
    }
    setError('');
    setForm({ ...form, no_whatsapp: digits });
  }

  function handleFormNext(e) {
    e.preventDefault();
    setError('');

    if (!/^08\d{7,12}$/.test(form.no_whatsapp)) {
      setError('Nomor WhatsApp harus diawali 08 dan terdiri dari 9–14 digit.');
      return;
    }

    if (!form.subject_id) {
      setError('Silakan pilih mata pelajaran lomba terlebih dahulu.');
      return;
    }

    setStep('confirm');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleConfirmSubmit() {
    setSubmitting(true);
    setError('');

    try {
      const payload = {
        subject_id: Number(form.subject_id),
        nama_lengkap: form.nama_lengkap.trim(),
        asal_sekolah: form.asal_sekolah.trim(),
        nama_orang_tua: form.nama_orang_tua.trim(),
        jenjang: form.jenjang,
        no_whatsapp: form.no_whatsapp.replace(/^0/, '62'),
      };

      const res = await apiFetch(`/events/${slug}/register`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const reg = res?.data || res?.registration || res;
      if (reg?.id) {
        router.push(`/public/pendaftaran/${reg.id}`);
      } else {
        router.push('/public/profil');
      }
    } catch (err) {
      const existingReg = err?.data?.data || err?.data;
      if (err?.status === 409 && existingReg?.id) {
        router.push(`/public/pendaftaran/${existingReg.id}`);
        return;
      }
      setError(err.message || 'Gagal mengirim formulir pendaftaran.');
      setSubmitting(false);
    }
  }

  const selectedSubject = event?.subjects?.find(
    (s) => String(s.id) === String(form.subject_id)
  );

  return (
    <div className="max-w-300 mx-auto px-5 pt-10 pb-20">
      {/* Tombol Kembali */}
      <button
        type="button"
        onClick={handleGoBack}
        className="w-12 h-12 rounded-full bg-garis hover:bg-garis flex items-center justify-center mb-6 text-muted cursor-pointer"
      >
        &#x2190;
      </button>

      {/* Stepper Bar (Step 01 - 03) */}
      {(step === 'form' || step === 'confirm') && (
        <div className="max-w-175 mx-auto mb-10 flex justify-between relative">
          <div className="absolute top-1/2 left-0 right-0 h-0.75 bg-garis -translate-y-1/2 z-1" />
          <div
            className="absolute top-1/2 left-0 h-0.75 bg-sukses -translate-y-1/2 z-1 transition-all duration-300"
            style={{ width: step === 'confirm' ? '50%' : '0%' }}
          />
          <span
            className={`relative z-2 bg-white px-2 text-xs font-semibold ${
              step === 'form' ? 'text-magenta' : 'text-sukses'
            }`}
          >
            01. Isi Formulir
          </span>
          <span
            className={`relative z-2 bg-white px-2 text-xs font-semibold ${
              step === 'confirm' ? 'text-magenta' : 'text-muted'
            }`}
          >
            02. Konfirmasi Data
          </span>
          <span className="relative z-2 bg-white px-2 text-xs font-semibold text-muted">
            03. Pembayaran
          </span>
        </div>
      )}

      {error && (
        <div className="min-h-12 mb-6 px-4 py-3 rounded-none bg-error/10 border border-error text-error text-xs font-semibold">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Memuat detail event...</p>
      ) : !event ? null : (
        <>
          {/* VIEW 1: DETAIL EVENT */}
          {step === 'detail' && (
            <>
              <span className="text-[0.85rem] font-semibold text-muted block mb-4">
                Event / {event.judul}
              </span>

              <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-10 items-start">
                <div>
                  <div className="border border-garis rounded-none h-72 sm:h-80 w-full flex items-center justify-center bg-gading overflow-hidden mb-6">
                    {event.poster_url ? (
                      <img
                        src={event.poster_url}
                        alt={event.judul}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="py-12 px-6 text-center font-semibold text-xl text-plum">
                        {event.judul}
                      </div>
                    )}
                  </div>

                  <h1 className="text-[1.8rem] font-semibold text-plum tracking-[-0.5px] leading-tight mb-2">
                    {event.judul}
                  </h1>

                  <p className="text-muted text-[0.85rem] mb-6 leading-[1.6] whitespace-pre-line">
                    {event.deskripsi ||
                      'Kompetisi akademik tingkat nasional untuk mengasah potensi dan prestasi pelajar Indonesia.'}
                  </p>

                  {event.subjects?.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-sm font-semibold text-plum mb-2">
                        Bidang / Mata Pelajaran
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {event.subjects.map((sub) => (
                          <span
                            key={sub.id}
                            className="px-3 py-1 rounded-full bg-violet/10 text-plum text-xs font-semibold"
                          >
                            {sub.nama}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <h3 className="text-[1.2rem] font-semibold text-plum mb-3">Jadwal</h3>
                  <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                    <span className="text-muted">Pendaftaran</span>
                    <strong className="text-plum font-semibold">
                      {formatRentangTanggal(event.pendaftaran_mulai, event.pendaftaran_selesai)}
                    </strong>
                  </div>
                  <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                    <span className="text-muted">Pelaksanaan</span>
                    <strong className="text-plum font-semibold">
                      {formatTanggal(event.tanggal_event)}
                    </strong>
                  </div>
                </div>

                {/* Sidebar */}
                <div className="border border-garis rounded-none p-7 bg-white">
                  <div className="text-magenta text-[0.75rem] font-semibold uppercase mb-1">
                    Pendaftaran
                  </div>
                  <div className="text-[1.8rem] font-semibold text-plum mb-5">
                    {formatRupiah(event.harga)}
                  </div>

                  {event.benefit && (
                    <div className="flex justify-between gap-4 py-3 border-t border-garis text-[0.85rem]">
                      <span className="text-muted shrink-0">Benefit</span>
                      <strong className="text-plum font-semibold text-right">
                        {event.benefit}
                      </strong>
                    </div>
                  )}

                  <div className="flex justify-between gap-4 py-3 border-t border-garis text-[0.85rem]">
                    <span className="text-muted shrink-0">Lokasi</span>
                    <strong className="text-plum font-semibold text-right">
                      {event.lokasi || '-'}
                    </strong>
                  </div>

                  <div className="flex justify-between gap-4 py-3 border-t border-garis text-[0.85rem] mb-6">
                    <span className="text-muted shrink-0">Kuota</span>
                    <strong className="text-plum font-semibold text-right">
                      {event.kuota ? `${event.kuota} Peserta` : 'Tidak Terbatas'}
                    </strong>
                  </div>

                  {event.bisa_daftar ? (
                    <button
                      type="button"
                      onClick={handleStartRegistration}
                      className="inline-flex items-center justify-center w-full bg-jingga hover:bg-jingga text-white py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase transition-colors cursor-pointer min-h-12"
                    >
                      DAFTAR EVENT
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center justify-center w-full bg-garis text-muted py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-not-allowed min-h-12"
                    >
                      PENDAFTARAN DITUTUP
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {/* VIEW 2: FORMULIR PENDAFTARAN (STEP 01) */}
          {step === 'form' && (
            <>
              <div className="max-w-200 mx-auto mb-6">
                <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px] mb-1">
                  Formulir Pendaftaran
                </h1>
                <p className="text-muted text-[0.95rem]">{event.judul}</p>
              </div>

              <div className="max-w-200 mx-auto border border-garis rounded-none p-7 bg-white">
                <form onSubmit={handleFormNext}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[0.8rem] font-semibold text-muted">
                        Nama Lengkap Peserta<span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Masukkan nama lengkap peserta"
                        value={form.nama_lengkap}
                        onChange={(e) => setForm({ ...form, nama_lengkap: cleanName(e.target.value) })}
                        className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-[0.85rem] focus:outline-none focus:border-jingga"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[0.8rem] font-semibold text-muted">
                        Jenjang<span className="text-error">*</span>
                      </label>
                      <select
                        required
                        value={form.jenjang}
                        onChange={(e) => setForm({ ...form, jenjang: e.target.value })}
                        className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-[0.85rem] bg-white focus:outline-none focus:border-jingga"
                      >
                        <option value="TK">TK</option>
                        <option value="SD">SD</option>
                        <option value="SMP">SMP</option>
                        <option value="SMA">SMA</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[0.8rem] font-semibold text-muted">
                        Asal Sekolah<span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Nama Sekolah"
                        value={form.asal_sekolah}
                        onChange={(e) => setForm({ ...form, asal_sekolah: cleanSchool(e.target.value) })}
                        className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-[0.85rem] focus:outline-none focus:border-jingga"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[0.8rem] font-semibold text-muted">
                        Pelajaran<span className="text-error">*</span>
                      </label>
                      <select
                        required
                        value={form.subject_id}
                        onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                        className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-[0.85rem] bg-white focus:outline-none focus:border-jingga"
                      >
                        <option value="" disabled>
                          Pilih mata pelajaran
                        </option>
                        {(event.subjects || []).map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.nama}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[0.8rem] font-semibold text-muted">
                        Nama Orang Tua / Wali<span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Masukkan Nama Orang Tua / Wali"
                        value={form.nama_orang_tua}
                        onChange={(e) => setForm({ ...form, nama_orang_tua: cleanName(e.target.value) })}
                        className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-[0.85rem] focus:outline-none focus:border-jingga"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[0.8rem] font-semibold text-muted">
                        WhatsApp Orang Tua / Wali<span className="text-error">*</span>
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        placeholder="081234567890"
                        value={form.no_whatsapp}
                        onChange={handleWhatsAppChange}
                        className="min-h-12 w-full px-3.5 py-2.5 border border-garis rounded-none text-[0.85rem] focus:outline-none focus:border-jingga"
                      />
                      <span className="text-xs text-muted">Gunakan 9–14 digit, diawali 08.</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center w-full bg-jingga hover:bg-jingga text-white py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                  >
                    LANJUT KONFIRMASI DATA
                  </button>
                </form>
              </div>
            </>
          )}

          {/* VIEW 3: KONFIRMASI DATA (STEP 02) */}
          {step === 'confirm' && (
            <>
              <div className="max-w-200 mx-auto mb-6">
                <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px] mb-1">
                  Konfirmasi Data
                </h1>
                <p className="text-muted text-[0.95rem]">
                  Pastikan semua data sudah benar sebelum melanjutkan.
                </p>
              </div>

              <div className="max-w-200 mx-auto border border-garis rounded-none p-7 bg-white">
                <div className="text-magenta text-[0.85rem] font-semibold tracking-[0.5px] uppercase border-b border-garis pb-3 mb-4">
                  {event.judul}
                </div>

                <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                  <span className="text-muted">Nama Lengkap Peserta</span>
                  <strong className="text-plum font-semibold">{form.nama_lengkap}</strong>
                </div>
                <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                  <span className="text-muted">Asal Sekolah</span>
                  <strong className="text-plum font-semibold">{form.asal_sekolah}</strong>
                </div>
                <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                  <span className="text-muted">Nama Orang Tua / Wali</span>
                  <strong className="text-plum font-semibold">{form.nama_orang_tua}</strong>
                </div>
                <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                  <span className="text-muted">Jenjang</span>
                  <strong className="text-plum font-semibold">{form.jenjang}</strong>
                </div>
                <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                  <span className="text-muted">Pelajaran</span>
                  <strong className="text-plum font-semibold">
                    {selectedSubject?.nama || '-'}
                  </strong>
                </div>
                <div className="flex justify-between py-2.5 border-b border-garis text-[0.85rem]">
                  <span className="text-muted">WhatsApp Orang Tua / Wali</span>
                  <strong className="text-plum font-semibold">{form.no_whatsapp}</strong>
                </div>

                <div className="flex justify-between py-3 mt-3 text-base">
                  <span className="text-muted">Biaya Pendaftaran</span>
                  <strong className="text-magenta text-[1.2rem] font-semibold">
                    {formatRupiah(event.harga)}
                  </strong>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4 mt-6">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setStep('form')}
                    className="inline-flex items-center justify-center bg-white text-muted border border-garis hover:bg-gading py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                  >
                    UBAH DATA
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmSubmit}
                    className="inline-flex items-center justify-center bg-jingga hover:bg-jingga disabled:opacity-50 text-white py-3.5 rounded-none text-[0.82rem] font-semibold tracking-[0.5px] uppercase cursor-pointer min-h-12"
                  >
                    {submitting ? 'MEMPROSES PENDAFTARAN...' : 'LANJUTKAN KE PEMBAYARAN'}
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function DetailEventPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-300 mx-auto px-5 pt-10 pb-20">
          <p className="text-sm text-muted">Memuat detail event...</p>
        </div>
      }
    >
      <DetailEventContent />
    </Suspense>
  );
}
