import BookForm from '../components/BookForm';

export default function AddBookPage() {
  return (
    <div>
      <p className="text-xs font-bold text-pink mb-1">Manajemen Buku</p>
      <h1 className="font-serif-custom text-2xl font-semibold mb-6">Tambah Buku Baru</h1>

      <BookForm />
    </div>
  );
}