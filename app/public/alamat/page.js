'use client';

import Link from 'next/link';
import AddressManager, { useAddresses } from '@/app/components/public/AddressManager';

export default function AlamatPage() {
  const addressBook = useAddresses();

  return (
    <div className="max-w-200 mx-auto px-5 pt-10 pb-20">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-[2rem] font-semibold text-plum tracking-[-0.5px] mb-1">Kelola Alamat</h1>
          <p className="text-[0.85rem] text-muted">Atur alamat pengiriman Anda</p>
        </div>
        <Link href="/public/keranjang" className="text-xs font-semibold text-muted hover:text-plum">
          KEMBALI KE CHECKOUT
        </Link>
      </div>

      <AddressManager {...addressBook} />
    </div>
  );
}
