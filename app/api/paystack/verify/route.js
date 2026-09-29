import { NextResponse } from 'next/server';
import { verifyPaystackTransaction } from '@/lib/paystack';
import { createOrderFromPayment, OrderError } from '@/lib/orders';

export async function GET(request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get('reference');

  if (!reference || !/^[A-Za-z0-9_-]{4,100}$/.test(reference)) {
    return NextResponse.json({ error: 'Reference required' }, { status: 400 });
  }

  try {
    const result = await verifyPaystackTransaction(reference);

    if (!result.status || result.data?.status !== 'success') {
      return NextResponse.json({ error: 'Payment not successful' }, { status: 400 });
    }

    const { order, amountOk } = await createOrderFromPayment(result.data);

    if (!amountOk) {
      return NextResponse.json(
        { error: 'The amount paid did not match your order. Please contact us with your reference.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, order });
  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Verify payment error:', error);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}
