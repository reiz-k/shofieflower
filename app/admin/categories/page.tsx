'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Pencil, Plus, Tags, Trash2, X } from 'lucide-react';

interface CategoryRow {
  category_id: number;
  name: string;
  slug: string;
  product_count: number;
}

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState<CategoryRow[] | null>(null);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/categories?counts=1');
    const data = await res.json();
    if (res.ok) setRows(data.categories);
    else setMessage({ type: 'error', text: data.error || 'Gagal memuat kategori.' });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const call = async (url: string, method: string, body?: unknown, okText?: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'Permintaan gagal.' });
        return false;
      }
      if (okText) setMessage({ type: 'ok', text: okText });
      await load();
      return true;
    } catch {
      setMessage({ type: 'error', text: 'Koneksi terputus. Coba lagi.' });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    if (await call('/api/admin/categories', 'POST', { name: newName }, `Kategori "${newName.trim()}" ditambahkan.`)) {
      setNewName('');
    }
  };

  const saveEdit = async (id: number) => {
    if (await call(`/api/admin/categories/${id}`, 'PATCH', { name: editName }, 'Nama kategori diperbarui.')) {
      setEditingId(null);
    }
  };

  const remove = async (row: CategoryRow) => {
    if (!confirm(`Hapus kategori "${row.name}"?`)) return;
    await call(`/api/admin/categories/${row.category_id}`, 'DELETE', undefined, `Kategori "${row.name}" dihapus.`);
  };

  const inputCls =
    'rounded-xl border border-[#E6E2DC] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1E463A]';
  const iconBtn =
    'p-2 rounded-lg hover:bg-[#FAF8F5] focus-visible:outline-2 focus-visible:outline-[#D96B8A] disabled:opacity-40';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#1E463A]">Kategori produk</h1>
        <p className="text-sm text-[#1E463A]/70 mt-1">
          Kategori muncul sebagai filter di katalog pelanggan. Kategori yang masih punya produk tidak bisa dihapus.
        </p>
      </div>

      <form onSubmit={add} className="flex gap-3">
        <label className="flex-1">
          <span className="sr-only">Nama kategori baru</span>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={100}
            placeholder="Nama kategori baru, misalnya Buket Bunga"
            className={`${inputCls} w-full`}
          />
        </label>
        <button
          type="submit"
          disabled={busy || !newName.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1E463A] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#15332A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96B8A]"
        >
          <Plus className="w-4 h-4" aria-hidden /> Tambah
        </button>
      </form>

      {message && (
        <p
          role={message.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-[#E8F0EC] border-[#1E463A]/15 text-[#1E463A]'
          }`}
        >
          {message.text}
        </p>
      )}

      {!rows ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" aria-label="Memuat" />
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-white border border-[#E6E2DC] rounded-2xl p-12 text-center">
          <Tags className="w-9 h-9 text-[#D96B8A] mx-auto mb-3" aria-hidden />
          <p className="font-serif text-xl font-bold">Belum ada kategori</p>
          <p className="text-sm text-[#1E463A]/70 mt-1">Tambahkan kategori pertama di kolom atas.</p>
        </div>
      ) : (
        <ul className="bg-white border border-[#E6E2DC] rounded-2xl divide-y divide-[#E6E2DC]">
          {rows.map((row) => (
            <li key={row.category_id} className="flex items-center gap-3 px-5 py-4">
              {editingId === row.category_id ? (
                <>
                  <input
                    autoFocus
                    aria-label={`Nama baru untuk ${row.name}`}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEdit(row.category_id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    maxLength={100}
                    className={`${inputCls} flex-1`}
                  />
                  <button type="button" disabled={busy} onClick={() => saveEdit(row.category_id)} className={iconBtn} aria-label="Simpan nama">
                    <Check className="w-4 h-4 text-[#1E463A]" />
                  </button>
                  <button type="button" onClick={() => setEditingId(null)} className={iconBtn} aria-label="Batal ubah">
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{row.name}</p>
                    <p className="text-xs text-[#7D8C87]">
                      {row.product_count} produk · /{row.slug}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(row.category_id);
                      setEditName(row.name);
                    }}
                    className={iconBtn}
                    aria-label={`Ubah ${row.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busy || row.product_count > 0}
                    title={row.product_count > 0 ? 'Masih dipakai produk' : undefined}
                    onClick={() => remove(row)}
                    className={iconBtn}
                    aria-label={`Hapus ${row.name}`}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
