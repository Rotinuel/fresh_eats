import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';
import { notifyCustomerWhatsApp } from '@/lib/whatsapp';

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded', 'failed'];

export async function GET(request, { params }) {
  // Full order (with customer contact details) is admin only
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { id } = await params;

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
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { id } = await params;

  try {
    const body = await request.json();
    const { status, admin_notes, payment_status } = body;

    if (status && !ORDER_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    if (payment_status && !PAYMENT_STATUSES.includes(payment_status)) {
      return NextResponse.json({ error: 'Invalid payment status' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Only notify the customer if the status actually changes
    const { data: before } = await supabase.from('orders').select('status').eq('id', id).maybeSingle();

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
    if (status && before?.status !== status) {
      const statusMessages = {
        confirmed: 'Your order has been confirmed and will be prepared shortly.',
        preparing: 'Your food is being prepared fresh for you! 👨‍🍳',
        out_for_delivery: 'Your order is on its way! Our rider is heading to you. 🛵',
        delivered: 'Your order has been delivered. Enjoy your meal! 🍽️',
        cancelled: 'Unfortunately, your order has been cancelled. Please contact us for a refund.',
      };

      if (statusMessages[status]) {
        // Awaited so it isn't cut off when the serverless function finishes
        await notifyCustomerWhatsApp(order, statusMessages[status]);
      }
    }

    return NextResponse.json({ success: true, order });
  } catch (error) {
    console.error('Update order error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}
