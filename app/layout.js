import { Plus_Jakarta_Sans, Playfair_Display } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-playfair',
});

export const metadata = {
  title: 'Yayasan Intan Mutia',
  description: 'Bersama tumbuh, berani berprestasi.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${playfair.variable}`}>
      <body className="antialiased bg-[#FBF9FC] text-[#1D1135]">
        {children}
      </body>
    </html>
  );
}