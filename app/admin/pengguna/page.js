'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import UserDetailModal from './components/UserDetailModal';

const ROLE_TABS = [
  { value: '', label: 'Semua' },
  { value: 'user', label: 'User / Peserta' },
  { value: 'admin', label: 'Admin' },
];

function formatTanggal(val) {
  if (!val) return '-';
  return new Date(val).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatWaNumber(hp) {
  if (!hp) return '';
  const digits = String(hp).replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export default function PenggunaPage() {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
  const [currentUserId, setCurrentUserId] = useState(null);

  const [roleFilter, setRoleFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [updatingRoleId, setUpdatingRoleId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Ambil ID admin yang sedang login agar tidak mengubah/menghapus akun sendiri
  useEffect(() => {
    apiFetch('/me')
      .then((data) => {
        const me = data?.user || data;
        if (me?.id) setCurrentUserId(me.id);
      })
      .catch(() => {});
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      if (roleFilter) params.set('role', roleFilter);
      if (searchQuery) params.set('q', searchQuery);

      const data = await apiFetch(`/admin/users?${params.toString()}`);
      setUsers(data?.users || []);
      setMeta(data?.meta || { current_page: 1, last_page: 1, per_page: 20, total: 0 });
    } catch (err) {
      if (err.status === 404) {
        setUsers([]);
        setMeta({ current_page: 1, last_page: 1, per_page: 20, total: 0 });
      } else {
        setError(err.message || 'Gagal memuat daftar pengguna.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, searchQuery]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  }

  function handleResetSearch() {
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }

  async function handleRoleChange(user, newRole) {
    if (user.role === newRole) return;
    if (!window.confirm(`Ubah role "${user.name}" menjadi ${newRole.toUpperCase()}?`)) {
      return;
    }

    setUpdatingRoleId(user.id);
    setError('');
    setSuccess('');

    try {
      await apiFetch(`/admin/users/${user.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });
      setSuccess(`Role ${user.name} berhasil diubah menjadi ${newRole}.`);
      await loadUsers();
    } catch (err) {
      setError(err.message || 'Gagal memperbarui role pengguna.');
    } finally {
      setUpdatingRoleId(null);
    }
  }

  async function handleDelete(user) {
    if (
      !window.confirm(
        `Hapus akun "${user.name}" (${user.email})? Seluruh riwayat pendaftaran event dan pesanan buku milik akun ini juga akan terhapus.`
      )
    ) {
      return;
    }

    setDeletingId(user.id);
    setError('');
    setSuccess('');

    try {
      await apiFetch(`/admin/users/${user.id}`, { method: 'DELETE' });
      setSuccess(`Akun ${user.name} berhasil dihapus.`);
      await loadUsers();
    } catch (err) {
      setError(err.message || 'Gagal menghapus pengguna.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold text-pink mb-1">Manajemen</p>
          <h1 className="font-serif-custom text-2xl font-semibold">Pengguna</h1>
        </div>

        <span className="text-xs text-textGray font-body">Total: {meta.total} pengguna</span>
      </div>

      {/* Filter Role & Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {ROLE_TABS.map((tab) => {
            const active = roleFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setRoleFilter(tab.value);
                  setPage(1);
                  setSuccess('');
                }}
                className={`px-3.5 py-1.5 rounded-[3px] text-xs font-body font-semibold border cursor-pointer ${
                  active
                    ? 'bg-purpleDark text-white border-purpleDark'
                    : 'bg-white text-textGray border-border hover:bg-[#fafafa]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 w-full md:w-auto">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama, email, atau no. HP..."
            className="w-full md:w-64 border border-border rounded-[3px] px-3 py-1.5 text-xs font-body bg-white focus:outline-none focus:border-purpleDark"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-[3px] bg-purpleDark text-white text-xs font-body font-semibold hover:opacity-90 cursor-pointer"
          >
            Cari
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={handleResetSearch}
              className="px-2.5 py-1.5 rounded-[3px] border border-border bg-white text-xs font-body text-textGray hover:bg-[#fafafa] cursor-pointer"
            >
              Reset
            </button>
          )}
        </form>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-[3px] bg-red/10 border border-red text-red text-xs font-body">{error}</div>
      )}
      {success && (
        <div className="mb-4 p-3 rounded-[3px] bg-[#e6f6ee] border border-teal/30 text-teal text-xs font-body">
          {success}
        </div>
      )}

      {/* Tabel Pengguna */}
      <div className="bg-white border border-border rounded-[3px] overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-textGray font-body">Memuat daftar pengguna...</p>
        ) : users.length === 0 ? (
          <p className="p-6 text-sm text-textGray font-body">Belum ada pengguna pada filter yang dipilih.</p>
        ) : (
          <table className="w-full min-w-[860px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-textGray bg-[#fafafa]">
                <th className="py-3 px-4 font-semibold">Nama & Email</th>
                <th className="py-3 px-4 font-semibold">No. Telepon</th>
                <th className="py-3 px-4 font-semibold">Aktivitas</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Bergabung</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee] text-sm font-body">
              {users.map((user) => {
                const isSelf = currentUserId === user.id;
                const waClean = formatWaNumber(user.phone);
                const regCount = Number(user.event_registrations_count ?? 0);
                const orderCount = Number(user.orders_count ?? 0);

                return (
                  <tr key={user.id} className="hover:bg-[#fcfcfc]">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-[#1f1f1f]">{user.name}</p>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-[3px] bg-sidebarActive text-purpleDark text-[10px] font-semibold">
                            Akun Anda
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-textGray">{user.email}</p>
                    </td>

                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      {waClean ? (
                        <a
                          href={`https://wa.me/${waClean}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-teal hover:underline"
                        >
                          +{waClean}
                        </a>
                      ) : (
                        <span className="text-textGray">-</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-[3px] bg-[#eef2ff] text-[#3730a3] text-[11px] font-semibold">
                          {regCount} Event
                        </span>
                        <span className="px-2 py-0.5 rounded-[3px] bg-[#fdf2f8] text-pink text-[11px] font-semibold">
                          {orderCount} Order
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        value={user.role}
                        disabled={isSelf || updatingRoleId === user.id}
                        onChange={(e) => handleRoleChange(user, e.target.value)}
                        title={isSelf ? 'Tidak dapat mengubah role sendiri' : 'Ubah role pengguna'}
                        className={`border border-border rounded-[3px] px-2.5 py-1 text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                          user.role === 'admin'
                            ? 'bg-sidebarActive text-purpleDark'
                            : 'bg-white text-[#1f1f1f]'
                        }`}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-textGray whitespace-nowrap">
                      {formatTanggal(user.created_at)}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(user.id)}
                          className="px-3 py-1 rounded-[3px] border border-border text-xs font-semibold text-purpleDark hover:bg-sidebarActive cursor-pointer"
                        >
                          Detail
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            disabled={deletingId === user.id}
                            onClick={() => handleDelete(user)}
                            className="px-3 py-1 rounded-[3px] border border-red/30 text-xs font-semibold text-red hover:bg-red/10 disabled:opacity-50 cursor-pointer"
                          >
                            {deletingId === user.id ? '...' : 'Hapus'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {meta.last_page > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-4 text-xs font-body text-textGray">
          <span>
            Halaman {meta.current_page} dari {meta.last_page} (Total {meta.total} pengguna)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-[3px] bg-white border border-border disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-[3px] bg-white border border-border disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      {/* Modal Detail Pengguna */}
      {selectedUserId && (
        <UserDetailModal
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}
    </div>
  );
}