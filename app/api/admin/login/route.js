import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { nanoid } from 'nanoid';

export async function POST(request) {
  try {
    const { password } = await request.json();

    const adminKey = process.env.ADMIN_SECRET_KEY;
    if (!adminKey) {
      return NextResponse.json({ error: 'Admin not configured' }, { status: 500 });
    }

    if (password !== adminKey) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const token = nanoid(64);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const supabase = createAdminClient();
    await supabase.from('admin_sessions').insert({
      token,
      expires_at: expiresAt.toISOString(),
    });

    return NextResponse.json({ token, expires_at: expiresAt });
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
