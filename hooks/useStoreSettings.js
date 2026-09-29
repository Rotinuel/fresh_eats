'use client';

import { useEffect, useState } from 'react';

const DEFAULTS = {
  deliveryFee: 1500,
  minOrderAmount: 0,
  storeOpen: true,
  whatsappNumber: '',
  loaded: false,
};

// Reads the public store settings (delivery fee, minimum order, open/closed, WhatsApp number)
// that the admin sets in /admin/settings.
export function useStoreSettings() {
  const [settings, setSettings] = useState(DEFAULTS);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/settings')
      .then((r) => r.json())
      .then(({ settings: s }) => {
        if (cancelled || !s) return;
        setSettings({
          deliveryFee: parseFloat(s.delivery_fee ?? DEFAULTS.deliveryFee) || 0,
          minOrderAmount: parseFloat(s.min_order_amount ?? 0) || 0,
          storeOpen: s.store_open !== 'false',
          whatsappNumber: s.whatsapp_number || '',
          loaded: true,
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return settings;
}
