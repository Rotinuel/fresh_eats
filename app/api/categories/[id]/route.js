import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { requireAdmin, pick } from '@/lib/auth';
import { CATEGORY_FIELDS } from '@/lib/fields';

export async function PATCH(request, { params }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await params;
    const body = await request.json();
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('categories')
      .update(pick(body, CATEGORY_FIELDS))
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ category: data });
  } catch (error) {
    console.error('Update category error:', error);
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await params;
    const supabase = createAdminClient();

    // Products in this category are kept; their category_id is set to NULL (ON DELETE SET NULL)
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete category error:', error);
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 });
  }
}
