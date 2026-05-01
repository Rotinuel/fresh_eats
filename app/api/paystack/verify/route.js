import { NextResponse } from 'next/server';
import { verifyPaystackTransaction } from '@/lib/paystack';
import { createAdminClient } from '@/lib/supabase';
import { generateOrderNumber } from '@/lib/utils';
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from '@/lib/email';
import { notifyAdminWhatsApp } from '@/lib/whatsapp';

export async function GET(request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get('reference');

  if (!reference) {
    return NextResponse.json({ error: 'Reference required' }, { status: 400 });
  }

  try {
    const result = await verifyPaystackTransaction(reference);

    if (!result.status || result.data.status !== 'success') {
      return NextResponse.json({ error: 'Payment not successful', data: result.data }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Check if order already created for this reference
    const { data: existingOrder } = await supabase
      .from('orders')
      .select('id, order_number, total, status')
      .eq('payment_reference', reference)
      .single();

    if (existingOrder) {
      return NextResponse.json({ success: true, order: existingOrder });
    }

    // Parse order data from Paystack metadata
    const metadata = result.data.metadata || {};
    let orderData = {};
    try {
      orderData = JSON.parse(metadata.order_data || '{}');
    } catch (_) {}

    const { data: settings } = await supabase
      .from('store_settings')
      .select('key, value')
      .eq('key', 'delivery_fee');

    const deliveryFee = parseFloat(settings?.[0]?.value || 1500);
    const amountPaid = result.data.amount / 100; // kobo to naira
    const subtotal = amountPaid - deliveryFee;

    const orderNumber = generateOrderNumber();
    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_name: orderData.customer_name || result.data.customer.first_name,
        customer_email: result.data.customer.email,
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
        paystack_transaction_id: result.data.id?.toString(),
      })
      .select()
      .single();

    if (error) {
      console.error('Order insert after payment error:', error);
      return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
    }

    // Send notifications
    Promise.allSettled([
      sendOrderConfirmationEmail(order),
      sendAdminOrderNotification(order),
      notifyAdminWhatsApp(order),
    ]);

    return NextResponse.json({ success: true, order });
  } catch (error) {
    console.error('Verify payment error:', error);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}
