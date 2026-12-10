/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Pindahkan indikator dev Next ke kiri bawah agar tidak menutupi
  // tombol menu admin di kanan atas saat pengembangan.
  devIndicators: {
    position: 'bottom-left',
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
