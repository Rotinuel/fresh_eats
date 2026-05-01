import { NextResponse } from 'next/server';
import { initializePaystackTransaction } from '@/lib/paystack';
import { nanoid } from 'nanoid';

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, amount, order_data } = body;

    if (!email || !amount) {
      return NextResponse.json({ error: 'Email and amount required' }, { status: 400 });
    }

    const reference = `FE-${nanoid(10).toUpperCase()}`;
    const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/order/success?ref=${reference}`;

    const result = await initializePaystackTransaction({
      email,
      amount,
      reference,
      metadata: {
        order_data: JSON.stringify(order_data),
        custom_fields: [
          {
            display_name: 'Customer Name',
            variable_name: 'customer_name',
            value: order_data?.customer_name || '',
          },
        ],
      },
      callbackUrl,
    });

    if (!result.status) {
      return NextResponse.json({ error: result.message || 'Failed to initialize payment' }, { status: 400 });
    }

    return NextResponse.json({
      authorization_url: result.data.authorization_url,
      reference: result.data.reference,
      access_code: result.data.access_code,
    });
  } catch (error) {
    console.error('Paystack init error:', error);
    return NextResponse.json({ error: 'Payment initialization failed' }, { status: 500 });
  }
}
