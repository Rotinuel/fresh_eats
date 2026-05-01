import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { notifyCustomerWhatsApp } from '@/lib/whatsapp';

export async function GET(request, { params }) {
  const { id } = params;

  try {
    const supabase = createAdminClient();
    const { data: order, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { id } = params;
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { status, admin_notes, payment_status } = body;

    const supabase = createAdminClient();

    const updates = {};
    if (status) updates.status = status;
    if (admin_notes !== undefined) updates.admin_notes = admin_notes;
    if (payment_status) updates.payment_status = payment_status;

    const { data: order, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Send WhatsApp update to customer if status changed
    if (status) {
      const statusMessages = {
        confirmed: 'Your order has been confirmed and will be prepared shortly.',
        preparing: 'Your food is being prepared fresh for you! 👨‍🍳',
        out_for_delivery: 'Your order is on its way! Our rider is heading to you. 🛵',
        delivered: 'Your order has been delivered. Enjoy your meal! 🍽️',
        cancelled: 'Unfortunately, your order has been cancelled. Please contact us for a refund.',
      };

      if (statusMessages[status]) {
        notifyCustomerWhatsApp(order, statusMessages[status]);
      }
    }

    return NextResponse.json({ success: true, order });
  } catch (error) {
    console.error('Update order error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}
