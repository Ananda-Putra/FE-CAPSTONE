'use client';

import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';

const LOGO_CANDIDATES = ['/aset/logo-intan-mutia.png'];
const YAYASAN_NAME = 'YAYASAN INTAN MUTIA';
const CONTACT_PHONE = '0812-3456-7890';

function formatTanggalHari(val) {
  if (!val) return '-';
  return new Date(val)
    .toLocaleDateString('id-ID', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
    .toUpperCase();
}

async function fetchLogoAsDataUrl() {
  for (const path of LOGO_CANDIDATES) {
    try { 
      const res = await fetch(encodeURI(path));
      if (!res.ok) continue;
      const blob = await res.blob();
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () =>
          resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      });
      if (dataUrl) return dataUrl;
    } catch {
      // Lanjut ke kandidat berikutnya
    }
  }
  return '';
}

export default function BuktiPendaftaranTicket({ registration, event }) {
  const ticketRef = useRef(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [downloading, setDownloading] = useState(false);

  const kodePeserta =
    registration?.kode_peserta || registration?.kode || `REG-${registration?.id || ''}`;
  const kodeTiket = String(
    registration?.kode_tiket || registration?.kode || registration?.id || 'TIKET'
  );
  const namaEvent = event?.judul || registration?.event?.judul || 'OLIMPIADE SAINS';
  const tanggalEvent = event?.tanggal_event || registration?.event?.tanggal_event;
  const namaBidang = registration?.subject?.nama || '-';
  const nomorKontak = event?.no_whatsapp || event?.kontak || CONTACT_PHONE;

  useEffect(() => {
    let active = true;

    fetchLogoAsDataUrl().then((url) => {
      if (active && url) setLogoDataUrl(url);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const qrLib = QRCode?.default || QRCode;

    if (!kodeTiket || !qrLib?.toDataURL) return;

    qrLib
      .toDataURL(kodeTiket, {
        width: 240,
        margin: 1,
        color: { dark: '#111827', light: '#ffffff' },
      })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [kodeTiket]);

  async function handleDownloadPdf() {
    if (!ticketRef.current) return;
    setDownloading(true);

    try {
      const qrLib = QRCode?.default || QRCode;
      let activeQrUrl = qrDataUrl;
      let activeLogoUrl = logoDataUrl;

      if (!activeLogoUrl) {
        activeLogoUrl = await fetchLogoAsDataUrl();
        if (activeLogoUrl) setLogoDataUrl(activeLogoUrl);
      }

      if (!activeQrUrl && qrLib?.toDataURL) {
        activeQrUrl = await qrLib.toDataURL(kodeTiket, {
          width: 240,
          margin: 1,
          color: { dark: '#111827', light: '#ffffff' },
        });
        setQrDataUrl(activeQrUrl);
      }

      await new Promise((resolve) => requestAnimationFrame(resolve));

      const preloadImage = (src) =>
        new Promise((resolve) => {
          if (!src) return resolve();
          const img = new Image();
          img.onload = resolve;
          img.onerror = resolve;
          img.src = src;
        });

      await Promise.all([preloadImage(activeQrUrl), preloadImage(activeLogoUrl)]);

      const canvas = await html2canvas(ticketRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const margin = 12;
      const contentWidth = pdfWidth - margin * 2;
      const contentHeight = (canvas.height * contentWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', margin, margin, contentWidth, contentHeight);
      pdf.save(`Bukti-Pendaftaran-${kodePeserta}.pdf`);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={downloading}
        onClick={handleDownloadPdf}
        className="inline-flex items-center justify-center bg-plum hover:bg-magenta disabled:opacity-50 text-white px-4 py-2 rounded-none text-xs font-semibold uppercase tracking-wider cursor-pointer print:hidden min-h-12"
      >
        {downloading ? 'MENYIAPKAN PDF...' : 'UNDUH TIKET (PDF)'}
      </button>

      {/* Template Tiket Tersembunyi untuk Dirender ke PDF (Lebar A4 794px) */}
      <div
        style={{
          position: 'absolute',
          left: '-10000px',
          top: 0,
          pointerEvents: 'none',
        }}
      >
        <div
          ref={ticketRef}
          style={{
            width: '794px',
            backgroundColor: '#ffffff',
            color: '#111827',
            fontFamily: 'Arial, Helvetica, sans-serif',
            padding: '32px 36px',
            boxSizing: 'border-box',
          }}
        >
          {/* HEADER: LOGO & KODE */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              borderBottom: '2px solid #22123b',
              marginBottom: '16px',
            }}
          >
            <tbody>
              <tr>
                <td style={{ width: '72%', verticalAlign: 'middle', paddingBottom: '12px' }}>
                  {logoDataUrl && (
                    <img
                      src={logoDataUrl}
                      alt={YAYASAN_NAME}
                      style={{
                        height: '58px',
                        width: 'auto',
                        maxWidth: '260px',
                        display: 'block',
                      }}
                    />
                  )}
                </td>

                <td
                  style={{
                    width: '28%',
                    verticalAlign: 'middle',
                    textAlign: 'right',
                    paddingBottom: '12px',
                  }}
                >
                  <table
                    style={{
                      marginLeft: 'auto',
                      borderCollapse: 'collapse',
                      border: '1px solid #22123b',
                      backgroundColor: '#f8f5fc',
                    }}
                  >
                    <tbody>
                      <tr>
                        <td style={{ padding: '6px 12px', textAlign: 'right' }}>
                          <div
                            style={{
                              fontSize: '9px',
                              color: '#6b7280',
                              textTransform: 'uppercase',
                              letterSpacing: '0.6px',
                            }}
                          >
                            KODE REGISTRASI
                          </div>
                          <div
                            style={{
                              fontSize: '14px',
                              fontWeight: 'bold',
                              color: '#22123b',
                              marginTop: '2px',
                            }}
                          >
                            {event?.kode || kodePeserta}
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </tbody>
          </table>

          {/* JUDUL */}
          <div style={{ textAlign: 'center', margin: '10px 0 18px' }}>
            <div
              style={{
                fontSize: '17px',
                fontWeight: 'bold',
                letterSpacing: '0.6px',
                textTransform: 'uppercase',
                color: '#22123b',
                marginBottom: '4px',
              }}
            >
              BUKTI PENDAFTARAN
            </div>
            <div
              style={{
                fontSize: '14px',
                fontWeight: 'bold',
                textTransform: 'uppercase',
                color: '#9e1c4e',
                marginBottom: '2px',
              }}
            >
              {namaEvent}
            </div>
            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 'bold',
                textTransform: 'uppercase',
                color: '#374151',
                letterSpacing: '0.4px',
              }}
            >
              {YAYASAN_NAME}
            </div>
          </div>

          {/* KOTAK DATA PESERTA & QR */}
          <div
            style={{
              border: '1.5px solid #22123b',
              padding: '20px 22px',
              position: 'relative',
              overflow: 'hidden',
              backgroundColor: '#ffffff',
            }}
          >
            {/* Watermark Tengah */}
            {logoDataUrl && (
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  pointerEvents: 'none',
                  zIndex: 0,
                }}
              >
                <img
                  src={logoDataUrl}
                  alt=""
                  style={{
                    width: '240px',
                    maxWidth: 'none',
                    opacity: 0.07,
                    display: 'block',
                  }}
                />
              </div>
            )}

            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                position: 'relative',
                zIndex: 1,
              }}
            >
              <tbody>
                <tr>
                  {/* Kiri: Biodata Peserta */}
                  <td style={{ width: '74%', verticalAlign: 'top', paddingRight: '16px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr>
                          <td
                            style={{
                              width: '130px',
                              padding: '5px 0',
                              fontSize: '13px',
                              color: '#374151',
                            }}
                          >
                            Kode Peserta
                          </td>
                          <td style={{ width: '14px', padding: '5px 0', fontSize: '13px' }}>:</td>
                          <td
                            style={{
                              padding: '5px 0',
                              fontSize: '13px',
                              fontWeight: 'bold',
                              color: '#22123b',
                              textTransform: 'uppercase',
                            }}
                          >
                            {kodePeserta}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '5px 0', fontSize: '13px', color: '#374151' }}>
                            Nama Lengkap
                          </td>
                          <td style={{ padding: '5px 0', fontSize: '13px' }}>:</td>
                          <td
                            style={{
                              padding: '5px 0',
                              fontSize: '13px',
                              fontWeight: 'bold',
                              color: '#111827',
                              textTransform: 'uppercase',
                            }}
                          >
                            {registration?.nama_lengkap || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td
                            style={{
                              padding: '5px 0',
                              fontSize: '13px',
                              color: '#374151',
                              verticalAlign: 'top',
                            }}
                          >
                            Asal Sekolah
                          </td>
                          <td style={{ padding: '5px 0', fontSize: '13px', verticalAlign: 'top' }}>
                            :
                          </td>
                          <td
                            style={{
                              padding: '5px 0',
                              fontSize: '13px',
                              textTransform: 'uppercase',
                              lineHeight: 1.4,
                            }}
                          >
                            {registration?.asal_sekolah || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '5px 0', fontSize: '13px', color: '#374151' }}>
                            Jenjang
                          </td>
                          <td style={{ padding: '5px 0', fontSize: '13px' }}>:</td>
                          <td
                            style={{
                              padding: '5px 0',
                              fontSize: '13px',
                              textTransform: 'uppercase',
                            }}
                          >
                            {registration?.jenjang || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '5px 0', fontSize: '13px', color: '#374151' }}>
                            Bidang
                          </td>
                          <td style={{ padding: '5px 0', fontSize: '13px' }}>:</td>
                          <td
                            style={{
                              padding: '5px 0',
                              fontSize: '13px',
                              textTransform: 'uppercase',
                            }}
                          >
                            {namaBidang}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '5px 0', fontSize: '13px', color: '#374151' }}>
                            Tgl. Kegiatan
                          </td>
                          <td style={{ padding: '5px 0', fontSize: '13px' }}>:</td>
                          <td
                            style={{
                              padding: '5px 0',
                              fontSize: '13px',
                              textTransform: 'uppercase',
                            }}
                          >
                            {formatTanggalHari(tanggalEvent)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>

                  {/* Kanan: QR Code */}
                  <td style={{ width: '26%', verticalAlign: 'top', textAlign: 'center' }}>
                    <div
                      style={{
                        width: '128px',
                        height: '128px',
                        margin: '0 auto',
                        border: '1.5px solid #22123b',
                        padding: '6px',
                        backgroundColor: '#ffffff',
                        boxSizing: 'border-box',
                      }}
                    >
                      {qrDataUrl && (
                        <img
                          src={qrDataUrl}
                          alt="QR Code"
                          style={{
                            width: '113px',
                            height: '113px',
                            maxWidth: 'none',
                            display: 'block',
                          }}
                        />
                      )}
                    </div>
                    <div
                      style={{
                        marginTop: '8px',
                        fontSize: '13px',
                        fontWeight: 'bold',
                        color: '#22123b',
                        letterSpacing: '0.6px',
                      }}
                    >
                      {kodeTiket}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* FOOTER */}
          <div
            style={{
              textAlign: 'center',
              marginTop: '14px',
              fontSize: '11px',
              lineHeight: 1.55,
              color: '#374151',
            }}
          >
            Data peserta yang tercantum sudah terdaftar resmi pada{' '}
            <strong style={{ color: '#22123b' }}>Olimpiade Yayasan Intan Mutia</strong>. Ikuti
            program kegiatan sesuai jadwal yang telah ditentukan.
            <br />
            Informasi lebih lanjut dapat menghubungi kami via Telp/WhatsApp{' '}
            <strong style={{ color: '#9e1c4e' }}>{nomorKontak}</strong>.
          </div>
          <div
            style={{
              textAlign: 'center',
              marginTop: '10px',
              fontSize: '11.5px',
              fontWeight: 'bold',
              fontStyle: 'italic',
              color: '#22123b',
            }}
          >
            &quot;Bersama Tumbuh, Berani Berprestasi&quot;
          </div>
        </div>
      </div>
    </>
  );
}