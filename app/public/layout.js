import { Suspense } from 'react';
import Navbar from '@/app/components/public/Navbar';
import Footer from '@/app/components/public/Footer';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gading text-plum font-body">
      <Suspense fallback={<div className="h-20 w-full bg-white" />}>
        <Navbar />
      </Suspense>
      <main className="grow">{children}</main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  );
}