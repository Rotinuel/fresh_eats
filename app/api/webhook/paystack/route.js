import { NextResponse } from 'next/server';
import { verifyPaystackWebhookSignature, verifyPaystackTransaction } from '@/lib/paystack';
import { createOrderFromPayment, OrderError } from '@/lib/orders';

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

  if (event.event !== 'charge.success') {
    return NextResponse.json({ received: true });
  }

  try {
    // Double-check with Paystack's API rather than trusting the event body alone
    const result = await verifyPaystackTransaction(event.data?.reference);
    if (!result.status || result.data?.status !== 'success') {
      return NextResponse.json({ received: true });
    }

    await createOrderFromPayment(result.data);
    return NextResponse.json({ received: true });
  } catch (error) {
    if (error instanceof OrderError) {
      // Bad/missing order data — retrying won't help
      console.error('Webhook order data problem:', error.message, event.data?.reference);
      return NextResponse.json({ received: true });
    }
    // Database or network error: return 500 so Paystack retries later instead of the order being lost
    console.error('Webhook processing error:', error);
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}
