import { NextResponse } from 'next/server';
import { supabase, createAdminClient } from '@/lib/supabase';
import { requireAdmin, pick } from '@/lib/auth';
import { CATEGORY_FIELDS } from '@/lib/fields';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return NextResponse.json({ categories: data });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const supabaseAdmin = createAdminClient();

    const { data, error } = await supabaseAdmin
      .from('categories')
      .insert(pick(body, CATEGORY_FIELDS))
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ category: data }, { status: 201 });
  } catch (error) {
    console.error('Create category error:', error);
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}
