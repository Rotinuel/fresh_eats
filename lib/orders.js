import { after } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { generateOrderNumber, formatCurrency } from '@/lib/utils';
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from '@/lib/email';
import { notifyAdminWhatsApp } from '@/lib/whatsapp';

// Fields that are safe to show a customer (no email / phone / address)
export const PUBLIC_ORDER_FIELDS =
  'id, order_number, items, subtotal, delivery_fee, total, status, payment_status, created_at';

export class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const MAX_QTY_PER_ITEM = 50;

/** Reads the store settings as a { key: value } object. */
export async function getStoreSettings(supabase) {
  const { data } = await supabase.from('store_settings').select('key, value');
  const settings = (data || []).reduce((acc, { key, value }) => {
    acc[key] = value;
    return acc;
  }, {});
  return {
    deliveryFee: parseFloat(settings.delivery_fee ?? '1500') || 0,
    minOrderAmount: parseFloat(settings.min_order_amount ?? '0') || 0,
    storeOpen: settings.store_open !== 'false',
  };
}

/**
 * Prices a cart using prices from the database — never from the browser.
 * `rawItems` only needs [{ id, quantity }]; any price/name sent by the client is ignored.
 *
 * enforceStoreRules=true  → used before payment: rejects closed store, unavailable items, below-minimum orders.
 * enforceStoreRules=false → used after payment: still prices from the DB but doesn't reject a paid order.
 */
export async function priceCart(supabase, rawItems, { enforceStoreRules = true } = {}) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new OrderError('Your cart is empty');
  }

  // Merge duplicates and validate quantities
  const quantities = new Map();
  for (const item of rawItems) {
    const id = typeof item?.id === 'string' ? item.id : null;
    const qty = Number.parseInt(item?.quantity, 10);
    if (!id || !Number.isFinite(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) {
      throw new OrderError('Invalid item in cart');
    }
    quantities.set(id, (quantities.get(id) || 0) + qty);
  }

  const ids = [...quantities.keys()];
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, price, unit, image_url, is_available')
    .in('id', ids);

  if (error) throw new OrderError('Could not load products', 500);

  const byId = new Map((products || []).map((p) => [p.id, p]));
  const items = [];
  for (const [id, quantity] of quantities) {
    const product = byId.get(id);
    if (!product) throw new OrderError('An item in your cart no longer exists. Please refresh your cart.');
    if (enforceStoreRules && !product.is_available) {
      throw new OrderError(`"${product.name}" is currently unavailable. Please remove it from your cart.`);
    }
    items.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      quantity,
      unit: product.unit,
      image_url: product.image_url,
    });
  }

  const settings = await getStoreSettings(supabase);

  if (enforceStoreRules) {
    if (!settings.storeOpen) {
      throw new OrderError('Sorry, the store is currently closed and not taking orders.');
    }
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  if (enforceStoreRules && subtotal < settings.minOrderAmount) {
    throw new OrderError(`Minimum order is ${formatCurrency(settings.minOrderAmount)}`);
  }

  const deliveryFee = settings.deliveryFee;
  return { items, subtotal, deliveryFee, total: subtotal + deliveryFee };
}

/** Validates and trims the customer/delivery details. */
export function cleanCustomer(input = {}) {
  const str = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const customer = {
    customer_name: str(input.customer_name, 120),
    customer_email: str(input.customer_email, 200).toLowerCase(),
    customer_phone: str(input.customer_phone, 30),
    delivery_address: str(input.delivery_address),
    delivery_city: str(input.delivery_city, 100),
    delivery_state: str(input.delivery_state, 50),
    delivery_notes: str(input.delivery_notes, 500),
  };
  if (
    !customer.customer_name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.customer_email) ||
    !customer.customer_phone ||
    !customer.delivery_address ||
    !customer.delivery_city ||
    !customer.delivery_state
  ) {
    throw new OrderError('Please fill in all required delivery details');
  }
  return customer;
}

/** Sends email + WhatsApp after the response is returned, and records whether they worked. */
export function queueOrderNotifications(order) {
  after(async () => {
    const supabase = createAdminClient();
    const results = await Promise.allSettled([
      sendOrderConfirmationEmail(order),
      sendAdminOrderNotification(order),
      notifyAdminWhatsApp(order),
    ]);
    await supabase
      .from('orders')
      .update({
        email_notified: results[0].status === 'fulfilled' && !!results[0].value?.success,
        whatsapp_notified: results[2].status === 'fulfilled' && !!results[2].value?.success,
      })
      .eq('id', order.id);
  });
}

async function findOrderByReference(supabase, reference) {
  const { data } = await supabase
    .from('orders')
    .select(PUBLIC_ORDER_FIELDS)
    .eq('payment_reference', reference)
    .maybeSingle();
  return data;
}

/**
 * Creates an order from a *verified* successful Paystack transaction.
 * Safe to call from both the success page (verify) and the webhook — only one order is ever created
 * per reference (requires the UNIQUE constraint on orders.payment_reference).
 *
 * Returns { order, created, amountOk }.
 */
export async function createOrderFromPayment(tx) {
  const supabase = createAdminClient();
  const reference = tx.reference;

  const existing = await findOrderByReference(supabase, reference);
  if (existing) {
    return { order: existing, created: false, amountOk: existing.payment_status === 'paid' };
  }

  let orderData = {};
  try {
    const raw = tx.metadata?.order_data;
    orderData = typeof raw === 'string' ? JSON.parse(raw) : raw || {};
  } catch (_) {}

  // Re-price from the database. Metadata can't be trusted for prices.
  const priced = await priceCart(supabase, orderData.items, { enforceStoreRules: false });

  const amountPaid = Number(tx.amount) / 100; // kobo → naira
  const currencyOk = !tx.currency || tx.currency === 'NGN';
  const amountOk = currencyOk && amountPaid + 0.005 >= priced.total;

  let customer;
  try {
    customer = cleanCustomer({ ...orderData, customer_email: orderData.customer_email || tx.customer?.email });
  } catch (_) {
    // Paid but details incomplete — still record the order so it isn't lost.
    customer = {
      customer_name: orderData.customer_name || tx.customer?.first_name || 'Customer',
      customer_email: tx.customer?.email || '',
      customer_phone: orderData.customer_phone || '',
      delivery_address: orderData.delivery_address || '',
      delivery_city: orderData.delivery_city || '',
      delivery_state: orderData.delivery_state || '',
      delivery_notes: orderData.delivery_notes || '',
    };
  }

  const insert = {
    order_number: generateOrderNumber(),
    ...customer,
    items: priced.items,
    subtotal: priced.subtotal,
    delivery_fee: priced.deliveryFee,
    total: priced.total,
    status: amountOk ? 'confirmed' : 'pending',
    payment_status: amountOk ? 'paid' : 'failed',
    payment_reference: reference,
    paystack_transaction_id: tx.id?.toString(),
    admin_notes: amountOk
      ? null
      : `⚠️ PAYMENT MISMATCH: received ${formatCurrency(amountPaid)} ${tx.currency || ''}, expected ${formatCurrency(priced.total)}. Do not prepare until checked.`,
  };

  const { data: order, error } = await supabase
    .from('orders')
    .insert(insert)
    .select()
    .single();

  if (error) {
    // 23505 = unique violation → the other path (webhook / verify) created it first
    if (error.code === '23505') {
      const again = await findOrderByReference(supabase, reference);
      if (again) return { order: again, created: false, amountOk: again.payment_status === 'paid' };
    }
    throw error;
  }

  if (amountOk) queueOrderNotifications(order);

  const publicOrder = Object.fromEntries(
    PUBLIC_ORDER_FIELDS.split(',').map((f) => f.trim()).map((f) => [f, order[f]])
  );
  return { order: publicOrder, created: true, amountOk };
}
