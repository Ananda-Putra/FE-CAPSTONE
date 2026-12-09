import { Suspense } from 'react';
import DetailPendaftaranClient from './DetailPendaftaranClient';

async function DetailPendaftaranLoader({ params }) {
  const { id } = await params;
  return <DetailPendaftaranClient id={id} />;
}

export default function DetailPendaftaranPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="max-w-285 mx-auto px-5 pt-10 pb-20">
          <p className="text-sm text-[#6b7280] text-center">Memuat data pendaftaran...</p>
        </div>
      }
    >
      <DetailPendaftaranLoader params={params} />
    </Suspense>
  );
}