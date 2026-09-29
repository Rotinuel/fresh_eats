import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { generateOrderNumber } from '@/lib/utils';
import { priceCart, cleanCustomer, queueOrderNotifications, OrderError } from '@/lib/orders';

// Creates an UNPAID order (e.g. pay-on-delivery / WhatsApp orders).
// Paid orders are only ever created by /api/paystack/verify or the Paystack webhook.
export async function POST(request) {
  try {
    const body = await request.json();
    const customer = cleanCustomer(body);

    const supabase = createAdminClient();
    const priced = await priceCart(supabase, body.items);

    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        order_number: generateOrderNumber(),
        ...customer,
        items: priced.items,
        subtotal: priced.subtotal,
        delivery_fee: priced.deliveryFee,
        total: priced.total,
        status: 'pending',
        payment_status: 'unpaid',
      })
      .select()
      .single();

    if (error) {
      console.error('Order creation error:', error);
      return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
    }

    queueOrderNotifications(order);

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        order_number: order.order_number,
        total: order.total,
        status: order.status,
      },
    }, { status: 201 });

  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Order API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request) {
  // Admin only - get all orders
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const supabase = createAdminClient();
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const limit = 20;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('orders')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({ orders: data, total: count, page, limit });
  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}
