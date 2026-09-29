import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { safeEqual } from '@/lib/auth';
import { nanoid } from 'nanoid';

export async function POST(request) {
  try {
    const { password } = await request.json();

    const adminKey = process.env.ADMIN_SECRET_KEY;
    if (!adminKey) {
      return NextResponse.json({ error: 'Admin not configured' }, { status: 500 });
    }

    if (!password || !safeEqual(password, adminKey)) {
      // Small delay slows down password guessing
      await new Promise((r) => setTimeout(r, 800));
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const token = nanoid(64);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const supabase = createAdminClient();

    // Clean up expired sessions while we're here
    await supabase.from('admin_sessions').delete().lt('expires_at', new Date().toISOString());

    const { error } = await supabase.from('admin_sessions').insert({
      token,
      expires_at: expiresAt.toISOString(),
    });

    if (error) {
      console.error('Admin session insert error:', error);
      return NextResponse.json({ error: 'Login failed' }, { status: 500 });
    }

    return NextResponse.json({ token, expires_at: expiresAt });
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
