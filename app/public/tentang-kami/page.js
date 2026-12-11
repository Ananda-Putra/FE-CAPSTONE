'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

const STATS = [
  { label: 'Tahun berdiri', value: '2022' },
  { label: 'Telah dilaksanakan di', value: '17 Provinsi' },
  { label: 'Telah dilaksanakan di', value: '112 Rayon' },
  { label: 'Total Peserta', value: '29.953+' },
];

const MISI_LIST = [
  'Meningkatkan ilmu pengetahuan bagi para pelajar, mengembangkan semangat dalam bidang akademis yang positif dikalangan pelajar, serta mengembangakan rasa keberanian dan rasa percaya diri bagi para peserta.',
  'Memberikan kesempatan bagi anak didik yang kurang mampu agar bisa ikut berkompetisi dijalur pendidikan.',
  'Menjalin tali silaturahmi antar sekolah maupun antar pelajar.',
];

const NILAI_LIST = [
  {
    num: '01',
    title: 'Integritas',
    desc: 'Penilaian dan pengumuman juara dilakukan transparan dan dapat dipertanggungjawabkan.',
  },
  {
    num: '02',
    title: 'Kualitas',
    desc: 'Soal dan buku disusun serta dikaji oleh pendidik berpengalaman.',
  },
  {
    num: '03',
    title: 'Inklusif',
    desc: 'Biaya terjangkau dan pendaftaran mudah untuk semua jenjang.',
  },
];

const PRESTASI_LIST = [
  'Kerja sama dengan beberapa kabupaten/kota',
  'Soal dan buku disusun serta dikaji oleh pendidik berpengalaman.',
  'Biaya terjangkau dan pendaftaran mudah untuk semua jenjang.',
];

const FALLBACK_GALERI = [
  {
    id: 'default-1',
    gambar_url: '/aset/dokumentasi1.jpg',
    judul: 'Momen Kompetisi Yayasan Intan Mutia 1',
  },
  {
    id: 'default-2',
    gambar_url: '/aset/dokumentasi2.jpg',
    judul: 'Momen Kompetisi Yayasan Intan Mutia 2',
  },
];

export default function TentangKamiPage() {
  const [galleries, setGalleries] = useState(FALLBACK_GALERI);

  useEffect(() => {
    let active = true;
    apiFetch('/galleries')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.data || [];
        if (list.length > 0) {
          setGalleries(list);
        }
      })
      .catch(() => {
        // Tetap gunakan FALLBACK_GALERI jika gagal memuat
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {/* Page Header */}
      <section className="bg-white border-b border-garis">
        <div className="max-w-[1200px] mx-auto px-5 py-10 text-center">
          <h1 className="font-serif-custom text-[22px] sm:text-[26px] font-semibold text-plum tracking-[-0.01em] mb-3">
            Tentang Kami
          </h1>
          <div className="w-52 h-px bg-plum mx-auto mb-4" />
          <p className="text-[12px] text-muted leading-[1.7] max-w-[1060px] mx-auto">
            Mengenal lebih dekat{' '}
            <span className="font-semibold text-plum">YAYASAN INTAN MUTIA</span> sebagai wadah
            pendidikan dan kompetisi untuk mendukung potensi serta prestasi generasi muda Indonesia.
          </p>
        </div>
      </section>

      {/* Hero Section */}
      <section className="bg-magenta/10 py-16 px-5">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex items-start justify-between gap-6 mb-3">
            <span className="font-serif-custom italic text-magenta text-[18px] leading-none">
              Tentang Kami
            </span>
          </div>
          <h2 className="font-serif-custom text-[32px] sm:text-[44px] lg:text-[48px] font-semibold text-plum tracking-[-0.01em] mb-5 leading-[1.08] max-w-[470px]">
            Bersama tumbuh, berani berprestasi.
          </h2>
          <p className="text-muted text-[14px] leading-[1.75] max-w-[470px]">
            Yayasan Intan Mutia lahir dari keyakinan sederhana: setiap anak punya potensi yang
            layak diberi panggung. Kami menghadirkan kompetisi yang adil, buku yang mendidik, dan
            apresiasi yang tulus bagi para juara.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-[1200px] mx-auto px-5 pt-15 pb-24 space-y-15">
        {/* Statistik (4 Kolom) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {STATS.map((item) => (
            <div
              key={item.label + item.value}
              className="border border-garis rounded-none py-7 px-7 bg-white"
            >
              <span className="text-[12px] text-muted block mb-3">{item.label}</span>
              <div className="font-serif-custom text-[34px] font-semibold text-magenta leading-none">
                {item.value}
              </div>
            </div>
          ))}
        </section>

        {/* Visi & Misi (2 Kolom) */}
        <section id="visi-misi" className="scroll-mt-24 grid grid-cols-1 md:grid-cols-2 gap-7">
          <div className="border border-garis rounded-none p-8 bg-white">
            <h2 className="font-serif-custom text-[22px] font-semibold text-magenta mb-3">Visi</h2>
            <p className="text-[0.85rem] text-muted leading-[1.6]">
              Yayasan Pendidikan Intan Mutia akan menjadi Lembaga Pelaksana Olimpiade Pendidikan
              untuk Memajukan Prestasi Pendidikan Anak-Anak Indonesia Baik Kancah Nasional maupun
              Internasional.
            </p>
          </div>

          <div className="border border-garis rounded-none p-8 bg-white">
            <h2 className="font-serif-custom text-[22px] font-semibold text-magenta mb-3">Misi</h2>
            <ol className="space-y-2.5 text-[0.85rem] text-muted leading-normal">
              {MISI_LIST.map((misi, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-semibold text-muted shrink-0">{idx + 1}.</span>
                  <span>{misi}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Nilai Kami (3 Kolom) */}
        <section>
          <span className="font-serif-custom italic text-magenta text-[18px] block mb-1.5">
            Nilai Kami
          </span>
          <h2 className="font-serif-custom text-[28px] sm:text-[32px] font-semibold text-plum tracking-[-0.01em] mb-6">
            Nilai yang kami pegang
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {NILAI_LIST.map((nilai) => (
              <div
                key={nilai.num}
                className="border border-garis rounded-none py-7 px-7 bg-white"
              >
                <div className="text-[1.5rem] font-semibold text-jingga mb-2">{nilai.num}</div>
                <h3 className="text-[1.1rem] font-semibold text-plum mb-2">{nilai.title}</h3>
                <p className="text-[0.82rem] text-muted leading-normal">{nilai.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Prestasi dan Kerja Sama (3 Kolom Ungu Tua) */}
        <section>
          <span className="font-serif-custom italic text-magenta text-[18px] block mb-1.5">
            Prestasi
          </span>
          <h2 className="font-serif-custom text-[28px] sm:text-[32px] font-semibold text-plum tracking-[-0.01em] mb-6">
            Prestasi dan kerja sama yayasan intan mutia
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {PRESTASI_LIST.map((teks, idx) => (
              <div
                key={idx}
                className="bg-plum text-white rounded-none p-6 text-[0.82rem] leading-normal"
              >
                {teks}
              </div>
            ))}
          </div>
        </section>

        {/* Galeri */}
        <section>
          <span className="font-serif-custom italic text-magenta text-[18px] block mb-1.5">
            Galeri
          </span>
          <h2 className="font-serif-custom text-[28px] sm:text-[32px] font-semibold text-plum tracking-[-0.01em] mb-6">
            Momen bersama yayasan intan mutia
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {galleries.map((item) => (
              <div
                key={item.id}
                className="border border-garis bg-white rounded-none overflow-hidden group"
              >
                <div className="h-80 overflow-hidden bg-gading flex items-center justify-center">
                  {item.gambar_url ? (
                    <img
                      src={item.gambar_url}
                      alt={item.judul || 'Dokumentasi Yayasan Intan Mutia'}
                      title={item.judul || ''}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <span className="font-serif-custom text-sm font-semibold text-plum px-4 text-center">
                      {item.judul || 'Dokumentasi Yayasan Intan Mutia'}
                    </span>
                  )}
                </div>
                <div className="bg-plum text-white text-center py-3.5 px-4 font-serif-custom text-[15px] font-semibold truncate">
                  {item.judul || 'Dokumentasi Yayasan Intan Mutia'}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}