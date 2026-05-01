import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { generateOrderNumber } from '@/lib/utils';
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from '@/lib/email';
import { notifyAdminWhatsApp } from '@/lib/whatsapp';

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      customer_name,
      customer_email,
      customer_phone,
      delivery_address,
      delivery_city,
      delivery_state,
      delivery_notes,
      items,
      payment_reference,
    } = body;

    // Validate required fields
    if (!customer_name || !customer_email || !customer_phone || !delivery_address || !items?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Fetch delivery fee from settings
    const { data: settings } = await supabase
      .from('store_settings')
      .select('key, value')
      .in('key', ['delivery_fee']);
    
    const deliveryFee = parseFloat(settings?.find(s => s.key === 'delivery_fee')?.value || 1500);

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = subtotal + deliveryFee;

    // Create order
    const orderNumber = generateOrderNumber();
    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_name,
        customer_email,
        customer_phone,
        delivery_address,
        delivery_city,
        delivery_state,
        delivery_notes,
        items,
        subtotal,
        delivery_fee: deliveryFee,
        total,
        status: 'pending',
        payment_status: payment_reference ? 'paid' : 'unpaid',
        payment_reference,
      })
      .select()
      .single();

    if (error) {
      console.error('Order creation error:', error);
      return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
    }

    // Send notifications (non-blocking)
    Promise.allSettled([
      sendOrderConfirmationEmail(order),
      sendAdminOrderNotification(order),
      notifyAdminWhatsApp(order),
    ]).then((results) => {
      // Update notification flags
      supabase
        .from('orders')
        .update({
          email_notified: results[0].status === 'fulfilled' && results[0].value?.success,
          whatsapp_notified: results[2].status === 'fulfilled' && results[2].value?.success,
        })
        .eq('id', order.id);
    });

    return NextResponse.json({ 
      success: true, 
      order: {
        id: order.id,
        order_number: order.order_number,
        total: order.total,
        status: order.status,
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Order API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request) {
  // Admin only - get all orders
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = createAdminClient();
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const page = parseInt(url.searchParams.get('page') || '1');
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
