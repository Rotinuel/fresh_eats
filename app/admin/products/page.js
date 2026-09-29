'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, X, Check } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';
import Image from 'next/image';

const EMPTY_FORM = {
  name: '', slug: '', description: '', price: '', original_price: '',
  image_url: '', stock_quantity: '0', is_available: true, is_featured: false,
  unit: 'piece', category_id: '',
};

export default function AdminProductsPage() {
  const { getAuthHeader } = useAdminAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'add' | product
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        fetch('/api/products?all=true', { headers: getAuthHeader() }),
        fetch('/api/categories'),
      ]);
      const [p, c] = await Promise.all([pRes.json(), cRes.json()]);
      setProducts(p.products || []);
      setCategories(c.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setModal('add');
  };

  const openEdit = (product) => {
    setForm({ ...EMPTY_FORM, ...product, price: product.price?.toString(), original_price: product.original_price?.toString() || '', stock_quantity: product.stock_quantity?.toString() });
    setModal(product);
  };

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => {
      const updated = { ...f, [name]: type === 'checkbox' ? checked : value };
      if (name === 'name') {
        updated.slug = value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      }
      return updated;
    });
  };

  const save = async () => {
    if (!form.name || !form.price) {
      toast.error('Name and price are required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: parseFloat(form.price),
        original_price: form.original_price ? parseFloat(form.original_price) : null,
        stock_quantity: parseInt(form.stock_quantity) || 0,
        category_id: form.category_id || null,
      };

      const isEdit = modal !== 'add';
      const res = await fetch(
        isEdit ? `/api/products/${modal.id}` : '/api/products',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
          body: JSON.stringify(payload),
        }
      );

      if (res.ok) {
        toast.success(isEdit ? 'Product updated!' : 'Product created!');
        setModal(null);
        fetchData();
      } else {
        const d = await res.json();
        toast.error(d.error || 'Failed to save');
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id, name) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE', headers: getAuthHeader() });
    if (res.ok) {
      toast.success('Product deleted');
      fetchData();
    } else {
      toast.error('Delete failed');
    }
  };

  const toggleAvailable = async (product) => {
    await fetch(`/api/products/${product.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ is_available: !product.is_available }),
    });
    fetchData();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-white text-xl font-bold">Products <span className="text-gray-500 font-normal text-base">({products.length})</span></h2>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm py-2">
          <Plus size={16} /> Add Product
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card h-48 animate-pulse">
              <div className="h-28 bg-dark-700" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-dark-700 rounded w-3/4" />
                <div className="h-3 bg-dark-700 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <div key={p.id} className="card overflow-hidden hover:border-brand-500/20 transition-colors">
              <div className="relative h-36 bg-dark-700">
                {p.image_url ? (
                  <Image src={p.image_url} alt={p.name} fill className="object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full text-4xl">🍽️</div>
                )}
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.is_available ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                    {p.is_available ? 'Live' : 'Hidden'}
                  </span>
                  {p.is_featured && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-400">★ Featured</span>
                  )}
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-1">
                  <h3 className="text-white font-semibold text-sm truncate">{p.name}</h3>
                  <p className="text-brand-400 font-bold text-sm ml-2 flex-shrink-0">{formatCurrency(p.price)}</p>
                </div>
                <p className="text-gray-500 text-xs mb-3 line-clamp-1">{p.description || 'No description'}</p>
                <div className="flex items-center gap-2">
                  <button onClick={() => openEdit(p)} className="flex-1 btn-secondary text-xs py-1.5 flex items-center justify-center gap-1">
                    <Pencil size={12} /> Edit
                  </button>
                  <button onClick={() => toggleAvailable(p)} className="px-3 py-1.5 rounded-lg bg-dark-700 hover:bg-dark-600 text-xs text-gray-400 hover:text-white transition-all">
                    {p.is_available ? 'Hide' : 'Show'}
                  </button>
                  <button onClick={() => deleteProduct(p.id, p.name)} className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-dark-800 border border-dark-600 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-dark-700">
              <h3 className="text-white font-semibold">{modal === 'add' ? 'Add Product' : `Edit: ${modal.name}`}</h3>
              <button onClick={() => setModal(null)} className="text-gray-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="label">Product Name *</label>
                  <input name="name" value={form.name} onChange={update} placeholder="e.g. Jollof Rice" className="input-field text-sm" />
                </div>
                <div>
                  <label className="label">Price (₦) *</label>
                  <input name="price" type="number" value={form.price} onChange={update} placeholder="2500" className="input-field text-sm" />
                </div>
                <div>
                  <label className="label">Original Price (₦)</label>
                  <input name="original_price" type="number" value={form.original_price} onChange={update} placeholder="3000" className="input-field text-sm" />
                </div>
                <div>
                  <label className="label">Category</label>
                  <select name="category_id" value={form.category_id} onChange={update} className="input-field text-sm">
                    <option value="">None</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Unit</label>
                  <select name="unit" value={form.unit} onChange={update} className="input-field text-sm">
                    {['piece', 'plate', 'pack', 'bottle', 'kg', 'serving'].map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="label">Image URL</label>
                  <input name="image_url" value={form.image_url} onChange={update} placeholder="https://..." className="input-field text-sm" />
                </div>
                <div className="col-span-2">
                  <label className="label">Description</label>
                  <textarea name="description" value={form.description} onChange={update} placeholder="Short description..." rows={2} className="input-field text-sm resize-none" />
                </div>
                <div>
                  <label className="label">Stock Qty</label>
                  <input name="stock_quantity" type="number" value={form.stock_quantity} onChange={update} className="input-field text-sm" />
                </div>
                <div className="flex items-end gap-4 pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="is_available" checked={form.is_available} onChange={update} className="rounded" />
                    <span className="text-sm text-gray-400">Available</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="is_featured" checked={form.is_featured} onChange={update} className="rounded" />
                    <span className="text-sm text-gray-400">Featured</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={() => setModal(null)} className="btn-secondary flex-1 text-sm">Cancel</button>
                <button onClick={save} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm">
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  {modal === 'add' ? 'Create' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
