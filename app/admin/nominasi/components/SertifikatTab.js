'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';

const DEFAULT_JENJANG = ['SD', 'SMP', 'SMA', 'Umum'];
const FONT_OPTIONS = ['Helvetica', 'Times-Roman', 'Courier', 'DejaVu Sans'];

export default function SertifikatTab({ eventId, subjects, loadingSubjects }) {
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [jenjangOptions, setJenjangOptions] = useState(DEFAULT_JENJANG);
  const [jenjang, setJenjang] = useState('SD');

  // State Template
  const [existingTemplate, setExistingTemplate] = useState(null);
  const [templateFile, setTemplateFile] = useState(null);
  const [previewBgUrl, setPreviewBgUrl] = useState('');
  const [sampleName, setSampleName] = useState('Muhammad Alif Pratama');
  const [tplForm, setTplForm] = useState({
    name_x: '421',
    name_y: '285',
    font_family: 'Helvetica',
    font_size: '28',
    font_color: '#1f1f1f',
  });
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);

  // State Generate & Daftar Sertifikat
  const [certificates, setCertificates] = useState([]);
  const [loadingCerts, setLoadingCerts] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Hitung lebar container preview untuk skala font
  const previewBoxRef = useRef(null);
  const [previewWidth, setPreviewWidth] = useState(500);

  useEffect(() => {
    if (!previewBoxRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setPreviewWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(previewBoxRef.current);
    return () => observer.disconnect();
  }, []);

  // Auto pilih mapel pertama
  useEffect(() => {
    if (subjects.length === 0) {
      setSelectedSubjectId('');
      return;
    }
    const exists = subjects.some((s) => String(s.id) === String(selectedSubjectId));
    if (!exists) {
      setSelectedSubjectId(String(subjects[0].id));
    }
  }, [subjects, selectedSubjectId]);

  // Ambil daftar jenjang unik dari peserta mapel terpilih
  useEffect(() => {
    if (!eventId || !selectedSubjectId) return;
    let active = true;

    apiFetch(`/admin/events/${eventId}/nilai?subject_id=${selectedSubjectId}`)
      .then((data) => {
        if (!active) return;
        const list = data?.nilai || [];
        const uniqueJenjang = Array.from(new Set(list.map((i) => i.jenjang).filter(Boolean)));
        if (uniqueJenjang.length > 0) {
          setJenjangOptions(uniqueJenjang);
          if (!uniqueJenjang.includes(jenjang)) {
            setJenjang(uniqueJenjang[0]);
          }
        } else {
          setJenjangOptions(DEFAULT_JENJANG);
        }
      })
      .catch(() => {
        if (active) setJenjangOptions(DEFAULT_JENJANG);
      });

    return () => {
      active = false;
    };
  }, [eventId, selectedSubjectId]);

  // Load template sertifikat
  const loadTemplate = useCallback(async () => {
    if (!eventId || !selectedSubjectId || !jenjang) return;

    setLoadingTemplate(true);
    setTemplateFile(null);
    try {
      const data = await apiFetch(
        `/admin/events/${eventId}/subjects/${selectedSubjectId}/certificate-template?jenjang=${encodeURIComponent(jenjang)}`
      );
      setExistingTemplate(data);
      setPreviewBgUrl(data?.file_url || '');
      setTplForm({
        name_x: String(data?.name_x ?? 421),
        name_y: String(data?.name_y ?? 285),
        font_family: data?.font_family || 'Helvetica',
        font_size: String(data?.font_size ?? 28),
        font_color: data?.font_color || '#1f1f1f',
      });
    } catch (err) {
      if (err.status === 404) {
        setExistingTemplate(null);
        setPreviewBgUrl('');
        setTplForm({
          name_x: '421',
          name_y: '285',
          font_family: 'Helvetica',
          font_size: '28',
          font_color: '#1f1f1f',
        });
      } else {
        setError(err.message || 'Gagal memuat template sertifikat.');
      }
    } finally {
      setLoadingTemplate(false);
    }
  }, [eventId, selectedSubjectId, jenjang]);

  // Load sertifikat yang sudah digenerate
  const loadCertificates = useCallback(async () => {
    if (!eventId || !selectedSubjectId || !jenjang) {
      setCertificates([]);
      return;
    }

    setLoadingCerts(true);
    try {
      const params = new URLSearchParams({ jenjang });
      const data = await apiFetch(
        `/admin/events/${eventId}/subjects/${selectedSubjectId}/certificates?${params.toString()}`
      );
      setCertificates(data?.certificates || []);
    } catch (err) {
      if (err.status === 404) {
        setCertificates([]);
      } else {
        setError(err.message || 'Gagal memuat daftar sertifikat.');
      }
    } finally {
      setLoadingCerts(false);
    }
  }, [eventId, selectedSubjectId, jenjang]);

  useEffect(() => {
    setError('');
    setSuccess('');
    loadTemplate();
    loadCertificates();
  }, [loadTemplate, loadCertificates]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setTemplateFile(file);
    setPreviewBgUrl(URL.createObjectURL(file));
  }

  function handlePreviewClick(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPt = Math.round(((e.clientX - rect.left) / rect.width) * 842);
    const yPt = Math.round(((e.clientY - rect.top) / rect.height) * 595);
    setTplForm((prev) => ({
      ...prev,
      name_x: String(Math.max(0, Math.min(842, xPt))),
      name_y: String(Math.max(0, Math.min(595, yPt))),
    }));
  }

  async function handleSaveTemplate(e) {
    e.preventDefault();
    if (!existingTemplate && !templateFile) {
      setError('Upload gambar background template sertifikat (JPG/PNG) terlebih dahulu.');
      return;
    }

    setSavingTemplate(true);
    setError('');
    setSuccess('');

    try {
      const fd = new FormData();
      fd.append('jenjang', jenjang);
      fd.append('name_x', tplForm.name_x);
      fd.append('name_y', tplForm.name_y);
      fd.append('font_family', tplForm.font_family);
      fd.append('font_size', tplForm.font_size);
      fd.append('font_color', tplForm.font_color);
      if (templateFile) {
        fd.append('file', templateFile);
      }

      await apiFetch(`/admin/events/${eventId}/subjects/${selectedSubjectId}/certificate-template`, {
        method: 'POST',
        body: fd,
      });

      setSuccess('Template sertifikat berhasil disimpan.');
      await loadTemplate();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan template sertifikat.');
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleGenerateCertificates() {
    if (!selectedSubjectId || !jenjang) return;

    setGenerating(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiFetch(`/admin/events/${eventId}/subjects/${selectedSubjectId}/certificates/generate`, {
        method: 'POST',
        body: JSON.stringify({ jenjang }),
      });
      setSuccess(`Berhasil generate ${data?.jumlah ?? 0} sertifikat (Rank 1–30).`);
      await loadCertificates();
    } catch (err) {
      setError(err.message || 'Gagal generate sertifikat.');
    } finally {
      setGenerating(false);
    }
  }

  // Cek apakah form berbeda dari template yang sudah tersimpan di database
  const hasUnsavedChanges =
    !existingTemplate ||
    Boolean(templateFile) ||
    String(existingTemplate.name_x) !== String(tplForm.name_x) ||
    String(existingTemplate.name_y) !== String(tplForm.name_y) ||
    String(existingTemplate.font_family) !== String(tplForm.font_family) ||
    String(existingTemplate.font_size) !== String(tplForm.font_size) ||
    String(existingTemplate.font_color).toLowerCase() !== String(tplForm.font_color).toLowerCase();

  const leftPercent = `${(Number(tplForm.name_x || 0) / 842) * 100}%`;
  const topPercent = `${(Number(tplForm.name_y || 0) / 595) * 100}%`;
  const scaledFontPx = Math.max(8, (Number(tplForm.font_size || 24) * previewWidth) / 842);

  const inputClass =
    'w-full border border-border rounded-[3px] px-3 py-2 text-sm font-body bg-white focus:outline-none focus:border-purpleDark';
  const labelClass = 'block text-xs font-semibold text-textGray mb-1 font-body';

  return (
    <div className="space-y-6">
      {/* Filter Mapel & Jenjang */}
      <div className="bg-white border border-border rounded-[3px] p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-textGray mb-1 font-body">
              Mata Pelajaran
            </label>
            <select
              value={selectedSubjectId}
              disabled={loadingSubjects || subjects.length === 0}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-60 border border-border rounded-[3px] px-3 py-2 text-sm font-body bg-white focus:outline-none focus:border-purpleDark"
            >
              {subjects.length === 0 && <option value="">Belum ada mata pelajaran</option>}
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-textGray mb-1 font-body">
              Jenjang
            </label>
            <select
              value={jenjang}
              onChange={(e) => setJenjang(e.target.value)}
              className="w-40 border border-border rounded-[3px] px-3 py-2 text-sm font-body bg-white focus:outline-none focus:border-purpleDark"
            >
              {jenjangOptions.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={generating || !existingTemplate || hasUnsavedChanges || !selectedSubjectId}
          onClick={handleGenerateCertificates}
          title={
            !existingTemplate
              ? 'Simpan template sertifikat terlebih dahulu'
              : hasUnsavedChanges
                ? 'Klik Simpan Template terlebih dahulu sebelum generate'
                : 'Generate PDF untuk Rank 1 - 30'
          }
          className="px-4 py-2 rounded-[3px] bg-purpleDark text-white text-sm font-body font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer"
        >
          {generating ? 'Memproses PDF...' : 'Generate Sertifikat (Rank 1–30)'}
        </button>
      </div>

      {hasUnsavedChanges && existingTemplate && (
        <div className="p-3 rounded-[3px] bg-[#fff4e5] border border-orange/30 text-orange text-xs font-body">
          Ada perubahan pengaturan template yang belum disimpan. Klik <strong>Simpan Template</strong> sebelum menekan{' '}
          <strong>Generate Sertifikat</strong>.
        </div>
      )}

      {error && (
        <div className="p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}
      {success && (
        <div className="p-3 rounded-[3px] bg-[#e6f6ee] border border-teal/30 text-teal text-xs font-body">
          {success}
        </div>
      )}

      {/* Bagian Template & Live Preview */}
      {selectedSubjectId && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Pengaturan Template */}
          <form
            onSubmit={handleSaveTemplate}
            className="lg:col-span-5 bg-white border border-border rounded-[3px] p-5 space-y-4"
          >
            <div className="border-b border-[#eee] pb-3">
              <h2 className="font-serif-custom text-base font-semibold">Template Sertifikat ({jenjang})</h2>
              <p className="text-xs text-textGray font-body mt-0.5">
                Ukuran kertas A4 Landscape (842pt × 595pt).
              </p>
            </div>

            <div>
              <label className={labelClass}>
                Background Template (JPG/PNG) {existingTemplate ? '(Opsional jika ganti)' : '*'}
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleFileChange}
                className="block w-full text-xs text-textGray font-body file:mr-3 file:py-2 file:px-3 file:rounded-[3px] file:border-0 file:text-xs file:font-semibold file:bg-sidebarActive file:text-purpleDark cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-textGray font-body">Posisi X (pt) *</label>
                  <button
                    type="button"
                    onClick={() => setTplForm((p) => ({ ...p, name_x: '421' }))}
                    className="text-[11px] font-semibold text-pink hover:underline cursor-pointer font-body"
                  >
                    Tengah (421)
                  </button>
                </div>
                <input
                  type="number"
                  min="0"
                  max="842"
                  value={tplForm.name_x}
                  onChange={(e) => setTplForm((p) => ({ ...p, name_x: e.target.value }))}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Posisi Y (pt) *</label>
                <input
                  type="number"
                  min="0"
                  max="595"
                  value={tplForm.name_y}
                  onChange={(e) => setTplForm((p) => ({ ...p, name_y: e.target.value }))}
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Jenis Font *</label>
                <select
                  value={tplForm.font_family}
                  onChange={(e) => setTplForm((p) => ({ ...p, font_family: e.target.value }))}
                  className={inputClass}
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Ukuran Font (pt) *</label>
                <input
                  type="number"
                  min="8"
                  max="120"
                  value={tplForm.font_size}
                  onChange={(e) => setTplForm((p) => ({ ...p, font_size: e.target.value }))}
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Warna Teks *</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={tplForm.font_color}
                  onChange={(e) => setTplForm((p) => ({ ...p, font_color: e.target.value }))}
                  className="h-9 w-12 border border-border rounded-[3px] p-0.5 bg-white cursor-pointer"
                />
                <input
                  type="text"
                  value={tplForm.font_color}
                  onChange={(e) => setTplForm((p) => ({ ...p, font_color: e.target.value }))}
                  placeholder="#1f1f1f"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingTemplate || loadingTemplate}
              className="w-full py-2 rounded-[3px] bg-purpleDark text-white text-sm font-body font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {savingTemplate ? 'Menyimpan Template...' : 'Simpan Template'}
            </button>
          </form>

          {/* Live Preview Template */}
          <div className="lg:col-span-7 bg-white border border-border rounded-[3px] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-custom text-base font-semibold">Preview Posisi Nama</h2>
                <p className="text-xs text-textGray font-body">
                  Klik pada area gambar untuk mengatur titik tengah koordinat X & Y secara langsung.
                </p>
              </div>
              <input
                type="text"
                value={sampleName}
                onChange={(e) => setSampleName(e.target.value)}
                placeholder="Contoh nama peserta"
                className="w-52 border border-border rounded-[3px] px-2.5 py-1 text-xs font-body focus:outline-none focus:border-purpleDark"
              />
            </div>

            <div
              ref={previewBoxRef}
              onClick={previewBgUrl ? handlePreviewClick : undefined}
              className={`relative w-full aspect-842/595 border border-border rounded-[3px] bg-[#f8f9fa] overflow-hidden select-none ${
                previewBgUrl ? 'cursor-crosshair' : ''
              }`}
            >
              {loadingTemplate ? (
                <div className="w-full h-full flex items-center justify-center text-xs text-textGray font-body">
                  Memuat template...
                </div>
              ) : previewBgUrl ? (
                <>
                  <img src={previewBgUrl} alt="Preview template sertifikat" className="w-full h-full object-fill" />
                  <div
                    style={{
                      position: 'absolute',
                      left: leftPercent,
                      top: topPercent,
                      transform: 'translateX(-50%)',
                      textAlign: 'center',
                      fontSize: `${scaledFontPx}px`,
                      color: tplForm.font_color,
                      fontFamily:
                        tplForm.font_family === 'Times-Roman'
                          ? 'serif'
                          : tplForm.font_family === 'Courier'
                            ? 'monospace'
                            : 'sans-serif',
                      lineHeight: 1,
                      whiteSpace: 'nowrap',
                    }}
                    className="pointer-events-none border border-dashed border-pink/70 px-1"
                  >
                    {sampleName || 'Nama Peserta'}
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-textGray font-body px-6 text-center">
                  Template untuk jenjang {jenjang} belum dibuat. Upload gambar template di sebelah kiri untuk melihat
                  preview.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Daftar Sertifikat Terbit */}
      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif-custom text-base font-semibold">Sertifikat Terbit ({jenjang})</h3>
          <span className="text-xs text-textGray font-body">Total: {certificates.length} sertifikat</span>
        </div>

        {loadingCerts ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat daftar sertifikat...</p>
        ) : certificates.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">
            Belum ada sertifikat digenerate untuk mata pelajaran & jenjang ini.
          </p>
        ) : (
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Kode</th>
                <th className="py-3 px-4 font-semibold">Nama Peserta</th>
                <th className="py-3 px-4 font-semibold">Mata Pelajaran</th>
                <th className="py-3 px-4 font-semibold">Jenjang</th>
                <th className="py-3 px-4 font-semibold">Waktu Generate</th>
                <th className="py-3 px-4 font-semibold text-right">File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {certificates.map((cert) => (
                <tr key={cert.id} className="hover:bg-[#fcfcfc]">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 rounded-[3px] bg-sidebarActive text-purpleDark text-xs font-semibold">
                      {cert.kode}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#1f1f1f]">{cert.nama_lengkap}</td>
                  <td className="py-3 px-4 text-xs text-textGray">{cert.mata_pelajaran || '-'}</td>
                  <td className="py-3 px-4 text-xs text-textGray">{cert.jenjang}</td>
                  <td className="py-3 px-4 text-xs text-textGray whitespace-nowrap">
                    {cert.generated_at
                      ? new Date(cert.generated_at).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '-'}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <a
                      href={cert.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block px-3 py-1 rounded-[3px] border border-border text-xs font-semibold text-purpleDark hover:bg-sidebarActive"
                    >
                      Lihat PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}