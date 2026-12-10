'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import BookForm from '../../components/BookForm';

function EditBookContent() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    apiFetch(`/admin/books/${id}`)
      .then((data) => setBook(data?.book || data))
      .catch((err) => setError(err.message || 'Gagal memuat data buku.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-sm text-textGray font-body">Memuat data buku...</p>;
  if (error) return <p className="text-sm text-red font-body">{error}</p>;
  if (!book) return null;

  return <BookForm initialData={book} />;
}

export default function EditBookPage() {
  return (
    <div>
      <p className="text-xs font-bold text-pink mb-1">Manajemen Buku</p>
      <h1 className="font-serif-custom text-2xl font-semibold mb-6">Edit Buku</h1>

      <Suspense fallback={<p className="text-sm text-textGray font-body">Memuat data buku...</p>}>
        <EditBookContent />
      </Suspense>
    </div>
  );
}