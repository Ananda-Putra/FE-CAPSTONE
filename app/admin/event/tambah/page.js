// app/admin/event/tambah/page.js
import EventForm from '../components/EventForm';

export default function TambahEventPage() {
  return (
    <div>
      <p className="text-xs font-bold text-pink mb-1">Manajemen Event</p>
      <h1 className="font-serif-custom text-2xl font-semibold mb-6">Tambah Event Baru</h1>
      <EventForm />
    </div>
  );
}