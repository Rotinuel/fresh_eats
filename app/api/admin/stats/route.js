import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const supabase = createAdminClient();

    const [ordersResult, revenueResult, productsResult, todayResult] = await Promise.all([
      // Total orders by status
      supabase.from('orders').select('status', { count: 'exact' }),

      // Revenue (paid orders)
      supabase
        .from('orders')
        .select('total')
        .eq('payment_status', 'paid'),

      // Products count
      supabase.from('products').select('id', { count: 'exact' }),

      // Today's orders
      supabase
        .from('orders')
        .select('id, total, status, customer_name, order_number, created_at')
        .gte('created_at', new Date().toISOString().split('T')[0])
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    const orders = ordersResult.data || [];
    const statusCounts = orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});

    const revenue = (revenueResult.data || []).reduce((sum, o) => sum + o.total, 0);

    return NextResponse.json({
      total_orders: orders.length,
      status_counts: statusCounts,
      total_revenue: revenue,
      total_products: productsResult.count || 0,
      todays_orders: todayResult.data || [],
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
