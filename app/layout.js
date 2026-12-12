import { EB_Garamond, Poppins } from 'next/font/google';
import './globals.css';

// Font aplikasi (sesuai style guide Figma: judul EB Garamond, isi Poppins)
const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-ebgaramond-src',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-poppins-body-src',
});

export const metadata = {
  title: 'Yayasan Intan Mutia',
  description: 'Olimpiade & Kompetisi Akademik Nasional Yayasan Intan Mutia',
  icons: {
    icon: '/aset/logo-imc.png',
    shortcut: '/aset/logo-imc.png',
    apple: '/aset/logo-imc.png',
  },
};
export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${ebGaramond.variable} ${poppins.variable}`}>
      <body className="antialiased bg-[#FBF9FC] text-[#1D1135]">
        {children}
      </body>
    </html>
  );
}
