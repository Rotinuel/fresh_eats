import { formatCurrency } from './utils';

// ─── WhatsApp via Twilio ──────────────────────────────────────────────────────
async function sendWhatsAppViaTwilio(to, message) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!accountSid || !authToken || !from) {
    console.warn('Twilio credentials missing, skipping WhatsApp notification');
    return { success: false, error: 'Twilio not configured' };
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const body = new URLSearchParams({
    From: from,
    To: `whatsapp:${to}`,
    Body: message,
  });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
      },
      body: body.toString(),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Twilio error');
    return { success: true, data };
  } catch (error) {
    console.error('WhatsApp send error:', error);
    return { success: false, error: error.message };
  }
}

// ─── Admin notification ───────────────────────────────────────────────────────
export async function notifyAdminWhatsApp(order) {
  const adminNumber = process.env.ADMIN_WHATSAPP_NUMBER;
  if (!adminNumber) return { success: false, error: 'Admin WhatsApp not configured' };

  const itemsList = order.items
    .map((item) => `  • ${item.name} ×${item.quantity} — ${formatCurrency(item.price * item.quantity)}`)
    .join('\n');

  const message = `
🔔 *NEW ORDER RECEIVED!*
━━━━━━━━━━━━━━━━━━
📋 *Order:* ${order.order_number}
💰 *Total:* ${formatCurrency(order.total)}
💳 *Payment:* ${order.payment_status.toUpperCase()}

👤 *Customer:*
  Name: ${order.customer_name}
  📱 ${order.customer_phone}
  📧 ${order.customer_email}

📍 *Delivery:*
  ${order.delivery_address}
  ${order.delivery_city}, ${order.delivery_state}
${order.delivery_notes ? `  Note: ${order.delivery_notes}` : ''}

🛒 *Items:*
${itemsList}

━━━━━━━━━━━━━━━━━━
🔗 Admin: ${process.env.NEXT_PUBLIC_APP_URL}/admin/orders
  `.trim();

  return sendWhatsAppViaTwilio(adminNumber, message);
}

// ─── Customer order update ────────────────────────────────────────────────────
export async function notifyCustomerWhatsApp(order, statusMessage) {
  const customerPhone = order.customer_phone;
  if (!customerPhone) return { success: false, error: 'No customer phone' };

  // Normalize phone number
  let phone = customerPhone.replace(/\s/g, '');
  if (phone.startsWith('0')) phone = '+234' + phone.slice(1);
  if (!phone.startsWith('+')) phone = '+234' + phone;

  const statusEmojis = {
    confirmed: '✅',
    preparing: '👨‍🍳',
    out_for_delivery: '🛵',
    delivered: '🎉',
    cancelled: '❌',
  };

  const emoji = statusEmojis[order.status] || '📦';

  const message = `
${emoji} *FreshEats Order Update*
━━━━━━━━━━━━━━━━━
Hi ${order.customer_name}!

Your order *${order.order_number}* has been updated.

📦 *Status:* ${statusMessage}

${order.status === 'delivered' ? '🙏 Thank you for ordering from FreshEats! Enjoy your meal.' : ''}
${order.status === 'out_for_delivery' ? '⏱️ Your food is on its way! Please be available to receive it.' : ''}

For support, reply to this message or call us.
  `.trim();

  return sendWhatsAppViaTwilio(phone, message);
}

// ─── Generate WhatsApp order link (fallback without Twilio) ───────────────────
// Runs in the browser, so the number must be passed in (e.g. the whatsapp_number store setting);
// server-only env vars like ADMIN_WHATSAPP_NUMBER are not available there.
export function generateWhatsAppOrderLink(order, whatsappNumber) {
  let adminNumber = (whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP || '').replace(/[^\d]/g, '');
  if (adminNumber.startsWith('0')) adminNumber = '234' + adminNumber.slice(1); // 0803… → 234803…
  const itemsList = order.items
    .map((item) => `• ${item.name} ×${item.quantity}`)
    .join('\n');

  const text = encodeURIComponent(
    `Hello! I'd like to place an order:\n\n${order.order_number ? `Order: ${order.order_number}\n` : ''}Name: ${order.customer_name}\nPhone: ${order.customer_phone}\nAddress: ${order.delivery_address}, ${order.delivery_city}\n\nItems:\n${itemsList}\n\nTotal: ${formatCurrency(order.total)}`
  );

  return `https://wa.me/${adminNumber}?text=${text}`;
}
