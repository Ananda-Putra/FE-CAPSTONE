import Link from 'next/link';

const PARTNERS = [
  { src: '/Aset/footer3.png', alt: 'Logo KMSI' },
  { src: '/Aset/footer2.png', alt: 'Logo Kemendikdasmen' },
  { src: '/Aset/footer1.png', alt: 'Logo Intan Mutia Competition' },
  { src: '/Aset/footer4.png', alt: 'Logo Genius Science Olympiad' },
];

export default function Footer() {
  return (
    <footer className="bg-white border-t border-[#E5DFEA] text-[#1D1135]">
      {/* Baris Partner Kami (Tampil untuk Guest & User Login) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center border-b border-[#EAE3F0]">
        <h2 className="font-serif-custom text-2xl sm:text-[32px] font-bold text-[#1D1135] tracking-[-0.015em] mb-2">
          Partner Kami
        </h2>
        <p className="text-xs text-[#6E687A] mb-10">
          Yayasan Intan Mutia bekerja sama dengan
        </p>

        <div className="flex flex-wrap items-center justify-center gap-10 md:gap-16">
          {PARTNERS.map((partner) => (
            <img
              key={partner.alt}
              src={partner.src}
              alt={partner.alt}
              className="h-20 sm:h-24 w-auto object-contain"
            />
          ))}
        </div>
      </div>

      {/* Baris Informasi & Kontak Yayasan */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 items-start">
          {/* Kolom 1: Logo Yayasan */}
          <div className="lg:col-span-3">
            <Link href="/public" className="inline-flex items-center gap-3">
              <img
                src="/Aset/footer1.png"
                alt="Logo Yayasan Intan Mutia"
                className="h-12 w-auto object-contain"
              />
              <div>
                <span className="block text-xs font-extrabold tracking-[0.14em] text-[#9C1C4E] uppercase leading-tight">
                  YAYASAN
                </span>
                <span className="block text-xs font-extrabold tracking-[0.14em] text-[#1D1135] uppercase leading-tight">
                  INTAN MUTIA
                </span>
              </div>
            </Link>
          </div>

          {/* Kolom 2: Deskripsi */}
          <div className="lg:col-span-4">
            <p className="text-xs text-[#6E687A] leading-[1.8]">
              Yayasan Intan Mutia adalah yayasan yang bergerak di bidang pendidikan, sosial, dan
              kemanusiaan yang berkomitmen mendukung generasi muda Indonesia dalam meraih prestasi
              akademik tingkat nasional.
            </p>
          </div>

          {/* Kolom 3: Layanan Kami */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-bold text-[#1D1135] mb-3.5">Layanan Kami</h4>
            <ul className="space-y-2.5 text-xs text-[#6E687A]">
              <li>0812-3456-7890</li>
              <li>info@intanmutia.or.id</li>
              <li className="leading-relaxed">
                Kec. Lowokwaru, Kota Malang, Jawa Timur
              </li>
            </ul>
          </div>

          {/* Kolom 4: Sosial Media */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-[#1D1135] mb-3.5">Sosial Media</h4>
            <ul className="space-y-2.5 text-xs text-[#6E687A]">
              <li>@intanmutia.official</li>
              <li>@kmsi.official</li>
              <li>@jso.official</li>
              <li>@imc.official</li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}