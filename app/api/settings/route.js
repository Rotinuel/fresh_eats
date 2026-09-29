import { NextResponse } from 'next/server';
import { supabase, createAdminClient } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('key, value');

    if (error) throw error;

    const settings = data.reduce((acc, { key, value }) => {
      acc[key] = value;
      return acc;
    }, {});

    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const supabaseAdmin = createAdminClient();

    const ALLOWED_KEYS = ['store_name', 'delivery_fee', 'min_order_amount', 'whatsapp_number', 'store_open'];

    const upserts = Object.entries(body)
      .filter(([key]) => ALLOWED_KEYS.includes(key))
      .map(([key, value]) => ({
      key,
      value: String(value),
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabaseAdmin
      .from('store_settings')
      .upsert(upserts, { onConflict: 'key' });

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Settings save error:', error);
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 });
  }
}
