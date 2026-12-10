'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import EventForm from '../../components/EventForm';

function EditEventContent() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    apiFetch(`/admin/events/${id}`)
      .then((data) => setEvent(data?.event || data))
      .catch((err) => setError(err.message || 'Gagal memuat data event.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-sm text-textGray font-body">Memuat data event...</p>;
  if (error) return <p className="text-sm text-red font-body">{error}</p>;
  if (!event) return null;

  return <EventForm initialData={event} />;
}

export default function EditEventPage() {
  return (
    <div>
      <p className="text-xs font-bold text-pink mb-1">Manajemen Event</p>
      <h1 className="font-serif-custom text-2xl font-semibold mb-6">Edit Event</h1>

      <Suspense fallback={<p className="text-sm text-textGray font-body">Memuat data event...</p>}>
        <EditEventContent />
      </Suspense>
    </div>
  );
}