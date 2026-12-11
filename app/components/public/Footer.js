'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const PARTNERS = [
  { src: '/aset/logo-kmsi.png', alt: 'Logo KMSI' },
  { src: '/aset/logo-kemendikdasmen.png', alt: 'Logo Kemendikdasmen' },
  { src: '/aset/logo-imc.png', alt: 'Logo Intan Mutia Competition' },
  { src: '/aset/logo-jso.png', alt: 'Logo Genius Science Olympiad' },
];

// Halaman alur pendaftaran/pembayaran: blok "Partner Kami" disembunyikan di HP
const PAYMENT_ROUTES = [
  '/public/event/',
  '/public/buku/',
  '/public/keranjang',
  '/public/pendaftaran/',
  '/public/pesanan/',
];

function PhoneIcon() {
  return (
    <svg
      className="w-3.5 h-3.5 shrink-0 mt-0.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 6.75c0 8.284 6.716 15 15 15h1.5a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
      />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      className="w-3.5 h-3.5 shrink-0 mt-0.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
      />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg
      className="w-3.5 h-3.5 shrink-0 mt-0.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
      />
    </svg>
  );
}

function SocialIcon() {
  return (
    <svg
      className="w-3.5 h-3.5 shrink-0 mt-0.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <rect x="3.75" y="3.75" width="16.5" height="16.5" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <path strokeLinecap="round" d="M16.8 7.2h.01" />
    </svg>
  );
}

export default function Footer() {
  const pathname = usePathname() || '';
  const hidePartnersOnMobile = PAYMENT_ROUTES.some((route) => pathname.startsWith(route));

  return (
    <footer className="bg-white border-t border-garis text-plum">
      {/* Baris Partner Kami (Tampil untuk Guest & User Login) */}
      <div
        className={`max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center border-b border-garis ${
          hidePartnersOnMobile ? 'hidden sm:block' : ''
        }`}
      >
        <h2 className="font-serif-custom text-2xl sm:text-[32px] font-semibold text-plum tracking-[-0.015em] mb-3">
          Partner Kami
        </h2>
        <div className="w-12 h-px bg-plum mx-auto mb-4" />
        <p className="text-xs text-muted mb-10">
          Yayasan Intan Mutia Bekerja Sama Dengan :
        </p>

        <div className="flex flex-wrap items-center justify-center gap-10 md:gap-16">
          {PARTNERS.map((partner) => (
            <img
              key={partner.alt}
              src={partner.src}
              alt={partner.alt}
              className="h-16 w-auto object-contain"
            />
          ))}
        </div>
      </div>

      {/* Baris Informasi & Kontak Yayasan */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 items-start">
          {/* Kolom 1: Logo Yayasan */}
          <div className="lg:col-span-3">
            <Link href="/public" className="inline-flex items-center">
              <img
                src="/aset/logo-intan-mutia.png"
                alt="Logo Yayasan Intan Mutia"
                className="h-9 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Kolom 2: Deskripsi */}
          <div className="lg:col-span-3">
            <p className="text-xs text-muted leading-[1.8]">
              Yayasan Intan Mutia adalah yayasan yang bergerak di bidang pendidikan, sosial, dan
              kemanusiaan yang berkomitmen mendukung generasi muda Indonesia dalam meraih prestasi
              akademik tingkat nasional.
            </p>
          </div>

          {/* Kolom 3: Customer Service */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-semibold text-plum mb-3.5">Customer Service</h4>
            <ul className="space-y-3 text-xs text-muted">
              <li className="flex items-start gap-2">
                <PhoneIcon />
                <span>0821-7722-9922</span>
              </li>
              <li className="flex items-start gap-2">
                <PhoneIcon />
                <span>0821-7722-9922</span>
              </li>
              <li className="flex items-start gap-2">
                <MailIcon />
                <span>intanmutiaeducation@gmail.com</span>
              </li>
              <li className="flex items-start gap-2">
                <PinIcon />
                <span className="leading-relaxed">
                  Bandara Efrina Residence Blok D10, Asrikaton, Pakis, Kab. Malang, Jawa Timur.
                </span>
              </li>
            </ul>
          </div>

          {/* Kolom 4: Social Media */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-semibold text-plum mb-3.5">Social Media</h4>
            <ul className="space-y-3 text-xs text-muted">
              <li className="flex items-start gap-2">
                <SocialIcon />
                <span>@intanmutia022</span>
              </li>
              <li className="flex items-start gap-2">
                <SocialIcon />
                <span>@intanmutia05</span>
              </li>
              <li className="flex items-start gap-2">
                <SocialIcon />
                <span>Intan Mutia Kmsi Jso</span>
              </li>
              <li className="flex items-start gap-2">
                <SocialIcon />
                <span>@intanmutia14</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Baris Copyright */}
      <div className="bg-plum">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center text-[11px] text-white/70">
          © 2026 Yayasan Intan Mutia. Seluruh hak cipta dilindungi.
        </div>
      </div>
    </footer>
  );
}