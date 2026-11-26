'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  FolderPlus,
  Loader2,
  X,
  Banknote,
  Layers,
} from 'lucide-react';

interface Category {
  category_id: number;
  name: string;
  slug: string;
}

interface VariantInput {
  variant_id?: number;
  size_or_type: string;
  stock_qty: number;
}

interface ProductItem {
  product_id: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  image: string;
  product_type: 'READY_STOCK' | 'PRE_ORDER' | 'RENTAL';
  is_customizable: boolean;
  custom_rules: { crafting_fee?: number; available_denominations?: number[] } | null;
  stock_availability: number;
  category: Category;
  variants: VariantInput[];
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Kategori Baru
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  // Modal Form Produk
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const [categoryId, setCategoryId] = useState<number>(1);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number>(0);
  const [image, setImage] = useState('');
  const [productType, setProductType] = useState<'READY_STOCK' | 'PRE_ORDER' | 'RENTAL'>(
    'READY_STOCK'
  );
  const [isCustomizable, setIsCustomizable] = useState(false);
  const [craftingFee, setCraftingFee] = useState<number>(50000);
  const [stockAvailability, setStockAvailability] = useState<number>(10);
  const [variants, setVariants] = useState<VariantInput[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch('/api/admin/products'),
        fetch('/api/admin/categories'),
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();

      setProducts(prodData.products || []);
      setCategories(catData.categories || []);
      if (catData.categories?.length > 0 && !editingId) {
        setCategoryId(catData.categories[0].category_id);
      }
    } finally {
      setLoading(false);
    }
  }, [editingId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setAddingCat(true);
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName }),
      });
      if (res.ok) {
        setNewCategoryName('');
        await loadData();
      }
    } finally {
      setAddingCat(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setCategoryId(categories[0]?.category_id || 1);
    setName('');
    setDescription('');
    setPrice(150000);
    setImage('');
    setProductType('READY_STOCK');
    setIsCustomizable(false);
    setCraftingFee(50000);
    setStockAvailability(10);
    setVariants([]);
    setModalOpen(true);
  };

  const openEditModal = (p: ProductItem) => {
    setEditingId(p.product_id);
    setCategoryId(p.category_id);
    setName(p.name);
    setDescription(p.description);
    setPrice(p.price);
    setImage(p.image);
    setProductType(p.product_type);
    setIsCustomizable(p.is_customizable);
    setCraftingFee(p.custom_rules?.crafting_fee ?? 50000);
    setStockAvailability(p.stock_availability);
    setVariants(
      p.variants.map((v) => ({
        variant_id: v.variant_id,
        size_or_type: v.size_or_type,
        stock_qty: v.stock_qty,
      }))
    );
    setModalOpen(true);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImg(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setImage(data.url);
      } else {
        alert(data.error || 'Gagal mengunggah gambar.');
      }
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const customRulesPayload = isCustomizable
        ? {
            allow_money_bouquet: true,
            crafting_fee: Number(craftingFee) || 50000,
            available_denominations: [5000, 10000, 20000, 50000, 100000],
          }
        : null;

      const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category_id: categoryId,
          name,
          description,
          price,
          image,
          product_type: productType,
          is_customizable: isCustomizable,
          custom_rules: customRulesPayload,
          stock_availability: stockAvailability,
          variants,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Gagal menyimpan produk.');
      } else {
        setModalOpen(false);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Hapus produk ini secara permanen?')) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Gagal menghapus produk.');
    } else {
      await loadData();
    }
  };

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#1E463A]">
            Manajemen Katalog Produk & Varian
          </h1>
          <p className="text-sm text-[#1E463A]/70 mt-1">
            Kelola buket Ready Stock, Pre-Order Custom Uang, dan unit Sewa (Toga / Jas / Papan).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1E463A] hover:bg-[#16352c] text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk Baru
        </button>
      </div>

      {/* Bar Kategori Cepat */}
      <div className="bg-white p-4 rounded-2xl border border-[#1E463A]/12 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#1E463A]/60 mr-1">
            Kategori:
          </span>
          {categories.map((cat) => (
            <span
              key={cat.category_id}
              className="px-3 py-1 rounded-full text-xs font-medium bg-[#FAF8F5] border border-[#1E463A]/15 text-[#1E463A]"
            >
              {cat.name}
            </span>
          ))}
        </div>

        <form onSubmit={handleAddCategory} className="flex items-center gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Kategori baru..."
            className="rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3 py-1.5 text-xs focus:outline-none focus:border-[#1E463A]"
          />
          <button
            type="submit"
            disabled={addingCat}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#D96B8A] text-white text-xs font-semibold hover:bg-[#c85a79]"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            Tambah
          </button>
        </form>
      </div>

      {/* Tabel Daftar Produk */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#1E463A]/12 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E463A]/10 bg-[#FAF8F5] text-xs uppercase tracking-wider text-[#1E463A]/70">
                <th className="py-3.5 px-4">Produk</th>
                <th className="py-3.5 px-4">Tipe & Custom</th>
                <th className="py-3.5 px-4">Harga Dasar</th>
                <th className="py-3.5 px-4">Stok / Varian Ukuran</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E463A]/10 text-sm">
              {products.map((prod) => (
                <tr key={prod.product_id} className="hover:bg-[#FAF8F5]/60">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={prod.image || '/uploads/placeholder.jpg'}
                        alt={prod.name}
                        className="w-12 h-12 rounded-xl object-cover bg-[#1E463A]/5 shrink-0"
                      />
                      <div>
                        <p className="font-bold text-[#1E463A]">{prod.name}</p>
                        <p className="text-xs text-[#1E463A]/60">{prod.category?.name}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 space-y-1">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        prod.product_type === 'RENTAL'
                          ? 'bg-amber-100 text-amber-800'
                          : prod.product_type === 'PRE_ORDER'
                          ? 'bg-pink-100 text-[#D96B8A]'
                          : 'bg-emerald-100 text-[#1E463A]'
                      }`}
                    >
                      {prod.product_type}
                    </span>
                    {prod.is_customizable && (
                      <p className="text-[11px] text-[#D96B8A] font-medium">
                        Custom Uang (Jasa:{' '}
                        {formatRupiah(prod.custom_rules?.crafting_fee ?? 50000)})
                      </p>
                    )}
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-[#1E463A]">
                    {formatRupiah(prod.price)}
                    {prod.product_type === 'RENTAL' && (
                      <span className="text-xs font-normal text-[#1E463A]/60"> / hari</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    {prod.variants.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {prod.variants.map((v, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-[#1E463A]/8 text-xs font-medium"
                          >
                            {v.size_or_type}: <strong>{v.stock_qty}</strong>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs font-medium">
                        {prod.stock_availability} unit tersedia
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(prod)}
                      className="p-2 rounded-lg text-[#1E463A] hover:bg-[#1E463A]/10"
                      title="Edit Produk"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(prod.product_id)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                      title="Hapus Produk"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Tambah / Edit Produk */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-[#1E463A]/10 pb-4">
              <h2 className="font-serif text-2xl font-bold text-[#1E463A]">
                {editingId ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[#FAF8F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Produk</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Kategori</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.category_id} value={c.category_id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Tipe Produk</label>
                  <select
                    value={productType}
                    onChange={(e) =>
                      setProductType(
                        e.target.value as 'READY_STOCK' | 'PRE_ORDER' | 'RENTAL'
                      )
                    }
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  >
                    <option value="READY_STOCK">READY_STOCK</option>
                    <option value="PRE_ORDER">PRE_ORDER</option>
                    <option value="RENTAL">RENTAL (Sewa)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Harga Dasar (Rp)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Stok Umum</label>
                  <input
                    type="number"
                    min={0}
                    value={stockAvailability}
                    onChange={(e) => setStockAvailability(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* Upload Gambar Lokal ke /public/uploads */}
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Foto Produk (Upload Lokal ke /public/uploads)
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D96B8A]/15 text-[#D96B8A] text-xs font-bold cursor-pointer hover:bg-[#D96B8A]/25">
                    {uploadingImg ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    Pilih File Gambar
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadFile}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="/uploads/nama-file.jpg"
                    className="flex-1 rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Deskripsi Produk</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
              </div>

              {/* Pengaturan JSON Aturan Custom Hiasan Uang */}
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#1E463A]/15 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCustomizable}
                    onChange={(e) => setIsCustomizable(e.target.checked)}
                    className="w-4 h-4 rounded text-[#1E463A]"
                  />
                  <span className="text-sm font-semibold flex items-center gap-1.5">
                    <Banknote className="w-4 h-4 text-[#D96B8A]" />
                    Aktifkan Kustomisasi Buket Uang & Kartu Ucapan
                  </span>
                </label>

                {isCustomizable && (
                  <div className="pl-6">
                    <label className="block text-xs font-semibold mb-1">
                      Tarif Jasa Rangkai Uang (JSON custom_rules.crafting_fee)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={craftingFee}
                      onChange={(e) => setCraftingFee(Number(e.target.value))}
                      className="w-48 rounded-xl border border-[#1E463A]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Pengelolaan Varian Ukuran (product_variants) */}
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#1E463A]/15 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#1E463A]" />
                    Varian Ukuran / Paket (Wajib untuk Produk RENTAL)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants([...variants, { size_or_type: '', stock_qty: 1 }])
                    }
                    className="text-xs font-bold text-[#D96B8A] hover:underline"
                  >
                    + Tambah Varian
                  </button>
                </div>

                {variants.map((v, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Ukuran (misal: M, L, XL)"
                      value={v.size_or_type}
                      onChange={(e) => {
                        const copy = [...variants];
                        copy[index].size_or_type = e.target.value;
                        setVariants(copy);
                      }}
                      className="flex-1 rounded-xl border border-[#1E463A]/20 bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Stok"
                      value={v.stock_qty}
                      onChange={(e) => {
                        const copy = [...variants];
                        copy[index].stock_qty = Number(e.target.value);
                        setVariants(copy);
                      }}
                      className="w-24 rounded-xl border border-[#1E463A]/20 bg-white px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setVariants(variants.filter((_, i) => i !== index))}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-[#1E463A]/20 text-sm font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-[#1E463A] text-white text-sm font-semibold hover:bg-[#16352c] flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}