import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';

// Lets the admin panel check whether its stored token is still valid.
export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  return NextResponse.json({ valid: true });
}
