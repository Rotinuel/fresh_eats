'use client';

import { useEffect, useState } from 'react';
import { Plus, Loader2, X, Check, Trash2, Pencil } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import toast from 'react-hot-toast';

const EMPTY_FORM = { name: '', slug: '', description: '', sort_order: '0' };

export default function AdminCategoriesPage() {
    const { getAuthHeader } = useAdminAuth();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(false);       // add modal
    const [editModal, setEditModal] = useState(null); // edit modal — holds category object
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    const fetch_ = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/categories');
            const data = await res.json();
            setCategories(data.categories || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetch_(); }, []);

    const update = (e) => {
        const { name, value } = e.target;
        setForm((f) => {
            const updated = { ...f, [name]: value };
            if (name === 'name') {
                updated.slug = value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
            }
            return updated;
        });
    };

    const save = async () => {
        if (!form.name || !form.slug) { toast.error('Name and slug required'); return; }
        setSaving(true);
        try {
            const res = await fetch('/api/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
                body: JSON.stringify({ ...form, sort_order: parseInt(form.sort_order) || 0 }),
            });
            if (res.ok) {
                toast.success('Category created!');
                setModal(false);
                setForm(EMPTY_FORM);
                fetch_();
            } else {
                const d = await res.json();
                toast.error(d.error || 'Failed');
            }
        } finally {
            setSaving(false);
        }
    };

    const openEdit = (cat) => {
        setForm({
            name: cat.name,
            slug: cat.slug,
            description: cat.description || '',
            sort_order: cat.sort_order?.toString() || '0',
        });
        setEditModal(cat);
    };

    const saveEdit = async () => {
        if (!form.name || !form.slug) { toast.error('Name and slug required'); return; }
        setSaving(true);
        try {
            const res = await fetch(`/api/categories/${editModal.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
                body: JSON.stringify({ ...form, sort_order: parseInt(form.sort_order) || 0 }),
            });
            if (res.ok) {
                toast.success('Category updated!');
                setEditModal(null);
                fetch_();
            } else {
                const d = await res.json();
                toast.error(d.error || 'Failed');
            }
        } finally {
            setSaving(false);
        }
    };

    const deleteCategory = async (id, name) => {
        if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
        const res = await fetch(`/api/categories/${id}`, {
            method: 'DELETE',
            headers: getAuthHeader(),
        });
        if (res.ok) { toast.success('Category deleted'); fetch_(); }
        else toast.error('Delete failed');
    };

    // Shared form fields used by both add and edit modals
    const FormFields = () => (
        <div className="p-6 space-y-4">
            <div>
                <label className="label">Category Name *</label>
                <input name="name" value={form.name} onChange={update} placeholder="e.g. Rice Dishes" className="input-field text-sm" />
            </div>
            <div>
                <label className="label">Slug *</label>
                <input name="slug" value={form.slug} onChange={update} placeholder="rice-dishes" className="input-field text-sm font-mono" />
            </div>
            <div>
                <label className="label">Description</label>
                <textarea name="description" value={form.description} onChange={update} placeholder="Short description..." rows={2} className="input-field text-sm resize-none" />
            </div>
            <div>
                <label className="label">Sort Order</label>
                <input name="sort_order" type="number" value={form.sort_order} onChange={update} className="input-field text-sm" />
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-white text-xl font-bold">
                    Categories <span className="text-gray-500 font-normal text-base">({categories.length})</span>
                </h2>
                <button
                    onClick={() => { setForm(EMPTY_FORM); setModal(true); }}
                    className="btn-primary flex items-center gap-2 text-sm py-2"
                >
                    <Plus size={16} /> Add Category
                </button>
            </div>

            {loading ? (
                <div className="space-y-3">
                    {[...Array(4)].map((_, i) => <div key={i} className="card h-16 animate-pulse" />)}
                </div>
            ) : (
                <div className="card overflow-hidden">
                    {categories.length === 0 ? (
                        <div className="p-12 text-center text-gray-500">No categories yet. Add one to get started.</div>
                    ) : (
                        <table className="w-full">
                            <thead className="bg-dark-700 text-xs text-gray-500 uppercase tracking-widest">
                            <tr>
                                <th className="px-4 py-3 text-left">Name</th>
                                <th className="px-4 py-3 text-left">Slug</th>
                                <th className="px-4 py-3 text-left">Description</th>
                                <th className="px-4 py-3 text-left">Order</th>
                                <th className="px-4 py-3 text-left">Actions</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-dark-700">
                            {categories.map((cat) => (
                                <tr key={cat.id} className="hover:bg-dark-700/50">
                                    <td className="px-4 py-3 text-white font-medium text-sm">{cat.name}</td>
                                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{cat.slug}</td>
                                    <td className="px-4 py-3 text-gray-500 text-sm truncate max-w-[200px]">{cat.description || '—'}</td>
                                    <td className="px-4 py-3 text-gray-500 text-sm">{cat.sort_order}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => openEdit(cat)}
                                                className="flex items-center gap-1 btn-secondary text-xs py-1 px-2"
                                            >
                                                <Pencil size={12} /> Edit
                                            </button>
                                            <button
                                                onClick={() => deleteCategory(cat.id, cat.name)}
                                                className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}

            {/* Add Modal */}
            {modal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <div className="bg-dark-800 border border-dark-600 rounded-2xl w-full max-w-md">
                        <div className="flex items-center justify-between p-6 border-b border-dark-700">
                            <h3 className="text-white font-semibold">Add Category</h3>
                            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <FormFields />
                        <div className="flex gap-3 px-6 pb-6">
                            <button onClick={() => setModal(false)} className="btn-secondary flex-1 text-sm">Cancel</button>
                            <button onClick={save} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm">
                                {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                Create
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {editModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <div className="bg-dark-800 border border-dark-600 rounded-2xl w-full max-w-md">
                        <div className="flex items-center justify-between p-6 border-b border-dark-700">
                            <h3 className="text-white font-semibold">Edit: {editModal.name}</h3>
                            <button onClick={() => setEditModal(null)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <FormFields />
                        <div className="flex gap-3 px-6 pb-6">
                            <button onClick={() => setEditModal(null)} className="btn-secondary flex-1 text-sm">Cancel</button>
                            <button onClick={saveEdit} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm">
                                {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                Save Changes
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
// 'use client';
//
// import { useEffect, useState } from 'react';
// import { Plus, Loader2, X, Check, Trash2, Pencil } from 'lucide-react';
// import { useAdminAuth } from '@/hooks/useAdminAuth';
// import toast from 'react-hot-toast';
//
// const EMPTY_FORM = { name: '', slug: '', description: '', sort_order: '0' };
//
// export default function AdminCategoriesPage() {
//   const { getAuthHeader } = useAdminAuth();
//   const [categories, setCategories] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [modal, setModal] = useState(false);
//   const [form, setForm] = useState(EMPTY_FORM);
//   const [saving, setSaving] = useState(false);
//   const [editModal, setEditModal] = useState(null); // holds category object
//
//   const fetch_ = async () => {
//     setLoading(true);
//     try {
//       const res = await fetch('/api/categories');
//       const data = await res.json();
//       setCategories(data.categories || []);
//     } finally {
//       setLoading(false);
//     }
//   };
//
//   useEffect(() => { fetch_(); }, []);
//
//   const update = (e) => {
//     const { name, value } = e.target;
//     setForm((f) => {
//       const updated = { ...f, [name]: value };
//       if (name === 'name') {
//         updated.slug = value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
//       }
//       return updated;
//     });
//   };
//   // const update = (e) => {
//   //   const { name, value } = e.target;
//   //   setForm((f) => ({ ...f, [name]: value };
//   //
//   //   if (name === 'name') {
//   //     updated.slug = value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
//   //   }
//   //   return updated;
//   // });
//   //   // if (name === 'name') {
//   //   //   setForm((f) => ({ ...f, slug: value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') }));
//   //   // }
//   // };
//
//   const save = async () => {
//     if (!form.name || !form.slug) { toast.error('Name and slug required'); return; }
//     setSaving(true);
//     try {
//       const res = await fetch('/api/categories', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
//         body: JSON.stringify({ ...form, sort_order: parseInt(form.sort_order) || 0 }),
//       });
//       if (res.ok) {
//         toast.success('Category created!');
//         setModal(false);
//         setForm(EMPTY_FORM);
//         fetch_();
//       } else {
//         const d = await res.json();
//         toast.error(d.error || 'Failed');
//       }
//     } finally {
//       setSaving(false);
//     }
//   };
//
//
//   const openEdit = (cat) => {
//     setForm({ name: cat.name, slug: cat.slug, description: cat.description || '', sort_order: cat.sort_order?.toString() || '0' });
//     setEditModal(cat);
//   };
//
//   const saveEdit = async () => {
//     setSaving(true);
//     try {
//       const res = await fetch(`/api/categories/${editModal.id}`, {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
//         body: JSON.stringify({ ...form, sort_order: parseInt(form.sort_order) || 0 }),
//       });
//       if (res.ok) {
//         toast.success('Category updated!');
//         setEditModal(null);
//         fetch_();
//       } else {
//         const d = await res.json();
//         toast.error(d.error || 'Failed');
//       }
//     } finally {
//       setSaving(false);
//     }
//   };
//
//   const deleteCategory = async (id, name) => {
//     if (!confirm(`Delete "${name}"?`)) return;
//     const res = await fetch(`/api/categories/${id}`, { method: 'DELETE', headers: getAuthHeader() });
//     if (res.ok) { toast.success('Deleted'); fetch_(); }
//     else toast.error('Delete failed');
//   };
//
//   return (
//     <div className="space-y-6">
//       <div className="flex items-center justify-between">
//         <h2 className="text-white text-xl font-bold">Categories</h2>
//         <button onClick={() => { setForm(EMPTY_FORM); setModal(true); }} className="btn-primary flex items-center gap-2 text-sm py-2">
//           <Plus size={16} /> Add Category
//         </button>
//       </div>
//
//       {loading ? (
//         <div className="space-y-3">
//           {[...Array(4)].map((_, i) => <div key={i} className="card h-16 animate-pulse" />)}
//         </div>
//       ) : (
//         <div className="card overflow-hidden">
//           {categories.length === 0 ? (
//             <div className="p-12 text-center text-gray-500">No categories yet. Add one to get started.</div>
//           ) : (
//             <table className="w-full">
//               <thead className="bg-dark-700 text-xs text-gray-500 uppercase tracking-widest">
//                 <tr>
//                   <th className="px-4 py-3 text-left">Name</th>
//                   <th className="px-4 py-3 text-left">Slug</th>
//                   <th className="px-4 py-3 text-left">Description</th>
//                   <th className="px-4 py-3 text-left">Order</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-dark-700">
//                 {categories.map((cat) => (
//                     <tr key={cat.id} className="hover:bg-dark-700/50">
//                       <td className="px-4 py-3 text-white font-medium text-sm">{cat.name}</td>
//                       <td className="px-4 py-3 text-gray-500 font-mono text-xs">{cat.slug}</td>
//                       <td className="px-4 py-3 text-gray-500 text-sm truncate max-w-[200px]">{cat.description || '—'}</td>
//                       <td className="px-4 py-3 text-gray-500 text-sm">{cat.sort_order}</td>
//                       {/*<td className="px-4 py-3">*/}
//                       {/*  <div className="flex items-center gap-2">*/}
//                       {/*    <button onClick={() => openEdit(cat)} className="btn-secondary text-xs py-1 px-2">Edit*/}
//                       {/*    </button>*/}
//                       {/*    <button onClick={() => deleteCategory(cat.id, cat.name)}*/}
//                       {/*            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400">*/}
//                       {/*      <Trash2 size={14}/>*/}
//                       {/*    </button>*/}
//                       {/*  </div>*/}
//                       {/*</td>*/}
//                     </tr>
//                 ))}
//               </tbody>
//             </table>
//           )}
//         </div>
//       )}
//
//       {editModal && (
//           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
//             <div className="bg-dark-800 border border-dark-600 rounded-2xl w-full max-w-md">
//               <div className="flex items-center justify-between p-6 border-b border-dark-700">
//               <h3 className="text-white font-semibold">Add Category</h3>
//               <button onClick={() => setEditModal(null)} className="text-gray-400 hover:text-white"><X size={20} /></button>
//             </div>
//             <div className="p-6 space-y-4">
//               <div>
//                 <label className="label">Category Name *</label>
//                 <input name="name" value={form.name} onChange={update} placeholder="e.g. Rice Dishes" className="input-field text-sm" />
//               </div>
//               <div>
//                 <label className="label">Slug *</label>
//                 <input name="slug" value={form.slug} onChange={update} placeholder="rice-dishes" className="input-field text-sm font-mono" />
//               </div>
//               <div>
//                 <label className="label">Description</label>
//                 <textarea name="description" value={form.description} onChange={update} placeholder="Short description..." rows={2} className="input-field text-sm resize-none" />
//               </div>
//               <div>
//                 <label className="label">Sort Order</label>
//                 <input name="sort_order" type="number" value={form.sort_order} onChange={update} className="input-field text-sm" />
//               </div>
//               <div className="flex gap-3">
//                 <button onClick={() => setEditModal(null)} className="btn-secondary flex-1 text-sm">Cancel</button>
//                 <button onClick={saveEdit} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm">
//                   {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
//                   Save Changes
//                 </button>
//               </div>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }
