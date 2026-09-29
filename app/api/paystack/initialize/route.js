import { NextResponse } from 'next/server';
import { initializePaystackTransaction } from '@/lib/paystack';
import { createAdminClient } from '@/lib/supabase';
import { priceCart, cleanCustomer, OrderError } from '@/lib/orders';
import { nanoid } from 'nanoid';

export async function POST(request) {
  try {
    const body = await request.json();
    const { order_data } = body || {};

    // Any `amount` sent by the browser is ignored — the total is worked out here from DB prices.
    const customer = cleanCustomer(order_data);
    const supabase = createAdminClient();
    const priced = await priceCart(supabase, order_data?.items);

    const reference = `FE-${nanoid(10).toUpperCase()}`;
    const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/order/success?ref=${reference}`;

    const result = await initializePaystackTransaction({
      email: customer.customer_email,
      amount: priced.total,
      reference,
      metadata: {
        // Keep metadata small: just IDs + quantities; prices are re-checked on verify
        order_data: JSON.stringify({
          ...customer,
          items: priced.items.map(({ id, quantity }) => ({ id, quantity })),
        }),
        custom_fields: [
          {
            display_name: 'Customer Name',
            variable_name: 'customer_name',
            value: customer.customer_name,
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
      total: priced.total,
    });
  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Paystack init error:', error);
    return NextResponse.json({ error: 'Payment initialization failed' }, { status: 500 });
  }
}
