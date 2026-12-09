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
      {/* Hero Section */}
      <section className="bg-[#f3e8ff] py-15 px-5">
        <div className="max-w-285 mx-auto">
          <span className="text-[#db2777] text-[0.85rem] font-bold tracking-[0.5px] block mb-2">
            Tentang kami
          </span>
          <h1 className="text-[2rem] sm:text-[2.5rem] font-extrabold text-[#2b0c3d] tracking-[-0.5px] mb-4 leading-[1.2] max-w-150">
            Bersama tumbuh, berani berprestasi.
          </h1>
          <p className="text-[#6b7280] text-[0.9rem] leading-[1.6] max-w-135">
            Yayasan Intan Mutia lahir dari keyakinan sederhana: setiap anak punya potensi yang
            layak diberi panggung. Kami menghadirkan kompetisi yang adil, buku yang mendidik, dan
            apresiasi yang tulus bagi para juara.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-285 mx-auto px-5 pt-15 pb-24 space-y-15">
        {/* Statistik (4 Kolom) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STATS.map((item) => (
            <div
              key={item.label + item.value}
              className="border border-[#e5e7eb] rounded-lg py-6 px-5 bg-white"
            >
              <span className="text-[0.72rem] text-[#6b7280] block mb-2">{item.label}</span>
              <div className="text-[1.8rem] font-extrabold text-[#db2777]">{item.value}</div>
            </div>
          ))}
        </section>

        {/* Visi & Misi (2 Kolom) */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-[#e5e7eb] rounded-lg p-8 bg-white">
            <h2 className="text-[1.1rem] font-extrabold text-[#db2777] mb-3">Visi</h2>
            <p className="text-[0.85rem] text-[#4b5563] leading-[1.6]">
              Yayasan Pendidikan Intan Mutia akan menjadi Lembaga Pelaksana Olimpiade Pendidikan
              untuk Memajukan Prestasi Pendidikan Anak-Anak Indonesia Baik Kancah Nasional maupun
              Internasional.
            </p>
          </div>

          <div className="border border-[#e5e7eb] rounded-lg p-8 bg-white">
            <h2 className="text-[1.1rem] font-extrabold text-[#db2777] mb-3">Misi</h2>
            <ol className="space-y-2.5 text-[0.85rem] text-[#4b5563] leading-normal">
              {MISI_LIST.map((misi, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-bold text-[#374151] shrink-0">{idx + 1}.</span>
                  <span>{misi}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Nilai Kami (3 Kolom) */}
        <section>
          <span className="text-[#db2777] text-[0.85rem] font-bold tracking-[0.5px] block mb-2">
            Nilai Kami
          </span>
          <h2 className="text-[1.8rem] font-extrabold text-[#2b0c3d] tracking-[-0.5px] mb-6">
            Nilai yang kami pegang
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {NILAI_LIST.map((nilai) => (
              <div
                key={nilai.num}
                className="border border-[#e5e7eb] rounded-lg py-7 px-6 bg-white"
              >
                <div className="text-[1.5rem] font-extrabold text-[#f97316] mb-2">{nilai.num}</div>
                <h3 className="text-[1.1rem] font-extrabold text-[#2b0c3d] mb-2">{nilai.title}</h3>
                <p className="text-[0.82rem] text-[#6b7280] leading-normal">{nilai.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Prestasi dan Kerja Sama (3 Kolom Ungu Tua) */}
        <section>
          <span className="text-[#db2777] text-[0.85rem] font-bold tracking-[0.5px] block mb-2">
            Prestasi
          </span>
          <h2 className="text-[1.8rem] font-extrabold text-[#2b0c3d] tracking-[-0.5px] mb-6">
            Prestasi dan kerja sama yayasan intan mutia
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {PRESTASI_LIST.map((teks, idx) => (
              <div
                key={idx}
                className="bg-[#24143a] text-white rounded-lg p-6 text-[0.82rem] leading-normal"
              >
                {teks}
              </div>
            ))}
          </div>
        </section>

        {/* Galeri */}
        <section>
          <span className="text-[#db2777] text-[0.85rem] font-bold tracking-[0.5px] block mb-2">
            Galeri
          </span>
          <h2 className="text-[1.8rem] font-extrabold text-[#2b0c3d] tracking-[-0.5px] mb-6">
            Momen bersama yayasan intan mutia
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {galleries.map((item) => (
              <div
                key={item.id}
                className="h-80 rounded-lg overflow-hidden bg-[#f3f4f6]"
              >
                <img
                  src={item.gambar_url}
                  alt={item.judul || 'Dokumentasi Yayasan Intan Mutia'}
                  title={item.judul || ''}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}