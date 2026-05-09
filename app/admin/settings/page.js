'use client';

import { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';
// import { createAdminClient } from '@/lib/supabase';
import toast from 'react-hot-toast';

export default function AdminSettingsPage() {
  const { getAuthHeader } = useAdminAuth();
  const [settings, setSettings] = useState({
    store_name: 'FreshEats',
    delivery_fee: '2000',
    min_order_amount: '2000',
    whatsapp_number: '',
    store_open: 'true',
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) setSettings(data.settings);

        setSettings(data);
      })
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        toast.success('Settings saved!');
      } else {
        toast.error('Failed to save');
      }
    } finally {
      setSaving(false);
    }
  };

  const update = (key, value) => setSettings((s) => ({ ...s, [key]: value }));

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="card p-5 h-20 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h2 className="text-white text-xl font-bold">Store Settings</h2>

      <div className="card p-6 space-y-5">
        <h3 className="text-white font-semibold border-b border-dark-700 pb-3">General</h3>

        <div>
          <label className="label">Store Name</label>
          <input
            value={settings.store_name}
            onChange={(e) => update('store_name', e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label className="label">Store Status</label>
          <select
            value={settings.store_open}
            onChange={(e) => update('store_open', e.target.value)}
            className="input-field"
          >
            <option value="true">Open — Accepting Orders</option>
            <option value="false">Closed — Not Accepting Orders</option>
          </select>
        </div>
      </div>

      <div className="card p-6 space-y-5">
        <h3 className="text-white font-semibold border-b border-dark-700 pb-3">Delivery & Pricing</h3>

        <div>
          <label className="label">Delivery Fee (₦)</label>
          <input
            type="number"
            value={settings.delivery_fee}
            onChange={(e) => update('delivery_fee', e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label className="label">Minimum Order Amount (₦)</label>
          <input
            type="number"
            value={settings.min_order_amount}
            onChange={(e) => update('min_order_amount', e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div className="card p-6 space-y-5">
        <h3 className="text-white font-semibold border-b border-dark-700 pb-3">Contact & Communication</h3>

        <div>
          <label className="label">Admin WhatsApp Number</label>
          <input
            value={settings.whatsapp_number}
            onChange={(e) => update('whatsapp_number', e.target.value)}
            placeholder="+2348012345678"
            className="input-field"
          />
          <p className="text-gray-600 text-xs mt-1">Include country code. Orders will be sent here via WhatsApp.</p>
        </div>
      </div>

      <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2">
        {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
        Save Settings
      </button>
    </div>
  );
}
