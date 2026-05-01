import { NextResponse } from 'next/server';
import { verifyPaystackWebhookSignature } from '@/lib/paystack';
import { createAdminClient } from '@/lib/supabase';
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from '@/lib/email';
import { notifyAdminWhatsApp } from '@/lib/whatsapp';
import { generateOrderNumber } from '@/lib/utils';

export async function POST(request) {
  const body = await request.text();
  const signature = request.headers.get('x-paystack-signature');

  if (!verifyPaystackWebhookSignature(body, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let event;
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const supabase = createAdminClient();

  if (event.event === 'charge.success') {
    const data = event.data;
    const reference = data.reference;

    // Check if already processed
    const { data: existing } = await supabase
      .from('orders')
      .select('id')
      .eq('payment_reference', reference)
      .single();

    if (existing) {
      return NextResponse.json({ received: true });
    }

    // Parse metadata
    let orderData = {};
    try {
      orderData = JSON.parse(data.metadata?.order_data || '{}');
    } catch (_) {}

    const { data: settings } = await supabase
      .from('store_settings')
      .select('key, value')
      .eq('key', 'delivery_fee');

    const deliveryFee = parseFloat(settings?.[0]?.value || 1500);
    const amountPaid = data.amount / 100;
    const subtotal = amountPaid - deliveryFee;

    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        order_number: generateOrderNumber(),
        customer_name: orderData.customer_name || data.customer?.first_name || 'Customer',
        customer_email: data.customer?.email || '',
        customer_phone: orderData.customer_phone || '',
        delivery_address: orderData.delivery_address || '',
        delivery_city: orderData.delivery_city || '',
        delivery_state: orderData.delivery_state || '',
        delivery_notes: orderData.delivery_notes || '',
        items: orderData.items || [],
        subtotal,
        delivery_fee: deliveryFee,
        total: amountPaid,
        status: 'confirmed',
        payment_status: 'paid',
        payment_reference: reference,
        paystack_transaction_id: data.id?.toString(),
      })
      .select()
      .single();

    if (!error && order) {
      Promise.allSettled([
        sendOrderConfirmationEmail(order),
        sendAdminOrderNotification(order),
        notifyAdminWhatsApp(order),
      ]);
    }
  }

  return NextResponse.json({ received: true });
}
