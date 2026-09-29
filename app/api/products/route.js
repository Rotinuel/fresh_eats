import { NextResponse } from 'next/server';
import { supabase, createAdminClient } from '@/lib/supabase';
import { requireAdmin, pick } from '@/lib/auth';
import { PRODUCT_FIELDS } from '@/lib/fields';

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const category = url.searchParams.get('category');
    const featured = url.searchParams.get('featured');
    const search = url.searchParams.get('search');
    const includeHidden = url.searchParams.get('all') === 'true';

    let client = supabase;
    if (includeHidden) {
      // Admin view: include unavailable products too
      const denied = await requireAdmin(request);
      if (denied) return denied;
      client = createAdminClient();
    }

    const filterByCategory = category && category !== 'all';

    let query = client
      .from('products')
      .select(filterByCategory ? '*, categories!inner(name, slug)' : '*, categories(name, slug)')
      .order('created_at', { ascending: false });

    if (!includeHidden) {
      query = query.eq('is_available', true);
    }
    if (filterByCategory) {
      query = query.eq('categories.slug', category);
    }
    if (featured === 'true') {
      query = query.eq('is_featured', true);
    }
    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ products: data });
  } catch (error) {
    console.error('Products fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const supabaseAdmin = createAdminClient();

    const { data, error } = await supabaseAdmin
      .from('products')
      .insert(pick(body, PRODUCT_FIELDS))
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ product: data }, { status: 201 });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
