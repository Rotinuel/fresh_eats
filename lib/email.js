import { Resend } from 'resend';
import { formatCurrency, formatDate } from './utils';

// Escape customer-entered text before putting it into email HTML
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const resend = new Resend(process.env.RESEND_API_KEY);

// ─── Customer Order Confirmation Email ───────────────────────────────────────
export async function sendOrderConfirmationEmail(order) {
  const itemsHtml = order.items
    .map(
      (item) => `
    <tr style="border-bottom: 1px solid #f0f0f0;">
      <td style="padding: 12px 0; font-size: 15px; color: #333;">${esc(item.name)}</td>
      <td style="padding: 12px 0; font-size: 15px; color: #666; text-align: center;">×${item.quantity}</td>
      <td style="padding: 12px 0; font-size: 15px; color: #333; text-align: right; font-weight: 600;">${formatCurrency(item.price * item.quantity)}</td>
    </tr>
  `
    )
    .join('');

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Confirmation</title>
</head>
<body style="margin: 0; padding: 0; background: #fafafa; font-family: 'Helvetica Neue', Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); margin-top: 32px; margin-bottom: 32px;">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #fb8c0a, #e06805); padding: 40px 32px; text-align: center;">
      <h1 style="margin: 0; color: white; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">🍽️ FreshEats</h1>
      <p style="margin: 8px 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">Order Confirmed!</p>
    </div>

    <!-- Order ID Banner -->
    <div style="background: #fff8ed; border-left: 4px solid #fb8c0a; padding: 16px 32px; margin: 0;">
      <p style="margin: 0; color: #666; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Your Order ID</p>
      <p style="margin: 4px 0 0; color: #e06805; font-size: 24px; font-weight: 800; letter-spacing: 2px;">${order.order_number}</p>
      <p style="margin: 4px 0 0; color: #888; font-size: 13px;">Placed on ${formatDate(order.created_at)}</p>
    </div>

    <!-- Body -->
    <div style="padding: 32px;">
      <p style="color: #333; font-size: 16px; margin: 0 0 24px;">Hi <strong>${esc(order.customer_name)}</strong>, thank you for your order! We're getting it ready for you. 🎉</p>

      <!-- Items -->
      <h3 style="color: #111; font-size: 16px; margin: 0 0 16px; padding-bottom: 8px; border-bottom: 2px solid #f0f0f0;">Order Items</h3>
      <table style="width: 100%; border-collapse: collapse;">
        ${itemsHtml}
        <tr style="border-top: 2px solid #f0f0f0;">
          <td colspan="2" style="padding: 12px 0; font-size: 14px; color: #666;">Subtotal</td>
          <td style="padding: 12px 0; font-size: 14px; color: #333; text-align: right;">${formatCurrency(order.subtotal)}</td>
        </tr>
        <tr>
          <td colspan="2" style="padding: 4px 0; font-size: 14px; color: #666;">Delivery Fee</td>
          <td style="padding: 4px 0; font-size: 14px; color: #333; text-align: right;">${formatCurrency(order.delivery_fee)}</td>
        </tr>
        <tr>
          <td colspan="2" style="padding: 12px 0; font-size: 18px; font-weight: 700; color: #111;">Total</td>
          <td style="padding: 12px 0; font-size: 18px; font-weight: 700; color: #e06805; text-align: right;">${formatCurrency(order.total)}</td>
        </tr>
      </table>

      <!-- Delivery Info -->
      <div style="background: #f9f9f9; border-radius: 12px; padding: 20px; margin-top: 24px;">
        <h3 style="color: #111; font-size: 15px; margin: 0 0 12px;">📍 Delivery Details</h3>
        <p style="margin: 4px 0; color: #555; font-size: 14px;"><strong>Address:</strong> ${esc(order.delivery_address)}</p>
        <p style="margin: 4px 0; color: #555; font-size: 14px;"><strong>City:</strong> ${esc(order.delivery_city)}, ${esc(order.delivery_state)}</p>
        <p style="margin: 4px 0; color: #555; font-size: 14px;"><strong>Phone:</strong> ${esc(order.customer_phone)}</p>
        ${order.delivery_notes ? `<p style="margin: 4px 0; color: #555; font-size: 14px;"><strong>Notes:</strong> ${esc(order.delivery_notes)}</p>` : ''}
      </div>

      <!-- Track Order -->
      <div style="text-align: center; margin-top: 32px;">
        <p style="color: #666; font-size: 14px; margin-bottom: 16px;">Keep your Order ID safe to track your delivery status.</p>
        <div style="display: inline-block; background: #fb8c0a; color: white; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 600; text-decoration: none;">
          Order ID: ${order.order_number}
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div style="background: #f9f9f9; padding: 24px 32px; text-align: center; border-top: 1px solid #f0f0f0;">
      <p style="margin: 0; color: #888; font-size: 13px;">Questions? Reply to this email or WhatsApp us at ${process.env.ADMIN_WHATSAPP_NUMBER}</p>
      <p style="margin: 8px 0 0; color: #bbb; font-size: 12px;">© ${new Date().getFullYear()} FreshEats. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;

  try {
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'orders@fresheats.com',
      to: order.customer_email,
      subject: `✅ Order Confirmed! Your Order ID: ${order.order_number}`,
      html,
    });
    return { success: true, data: result };
  } catch (error) {
    console.error('Failed to send customer email:', error);
    return { success: false, error };
  }
}

// ─── Admin New Order Notification Email ──────────────────────────────────────
export async function sendAdminOrderNotification(order) {
  const itemsList = order.items
    .map((item) => `• ${esc(item.name)} ×${item.quantity} — ${formatCurrency(item.price * item.quantity)}`)
    .join('\n');

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin: 0; padding: 0; background: #0d0d0d; font-family: 'Helvetica Neue', Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background: #141414; border-radius: 16px; overflow: hidden; margin-top: 32px; border: 1px solid #252525;">
    
    <div style="background: linear-gradient(135deg, #fb8c0a, #ba4b09); padding: 28px 32px;">
      <h1 style="margin: 0; color: white; font-size: 22px; font-weight: 800;">🔔 New Order Received!</h1>
      <p style="margin: 6px 0 0; color: rgba(255,255,255,0.8); font-size: 14px;">Placed ${formatDate(order.created_at)}</p>
    </div>

    <div style="padding: 28px 32px;">
      <div style="background: #1c1c1c; border-radius: 10px; padding: 16px 20px; margin-bottom: 20px; border-left: 4px solid #fb8c0a;">
        <p style="margin: 0; color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Order Number</p>
        <p style="margin: 4px 0 0; color: #fb8c0a; font-size: 22px; font-weight: 800;">${order.order_number}</p>
      </div>

      <h3 style="color: #fb8c0a; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 12px;">Customer</h3>
      <p style="margin: 4px 0; color: #ccc; font-size: 15px;"><strong style="color: white;">${esc(order.customer_name)}</strong></p>
      <p style="margin: 4px 0; color: #ccc; font-size: 14px;">📧 ${esc(order.customer_email)}</p>
      <p style="margin: 4px 0; color: #ccc; font-size: 14px;">📱 ${esc(order.customer_phone)}</p>
      <p style="margin: 4px 0; color: #ccc; font-size: 14px;">📍 ${esc(order.delivery_address)}, ${esc(order.delivery_city)}, ${esc(order.delivery_state)}</p>

      <h3 style="color: #fb8c0a; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; margin: 20px 0 12px;">Items Ordered</h3>
      <div style="background: #1c1c1c; border-radius: 10px; padding: 16px 20px;">
        ${order.items.map((item) => `
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #252525;">
            <span style="color: #ccc; font-size: 14px;">${esc(item.name)} ×${item.quantity}</span>
            <span style="color: white; font-weight: 600; font-size: 14px;">${formatCurrency(item.price * item.quantity)}</span>
          </div>
        `).join('')}
        <div style="padding: 12px 0 0; text-align: right;">
          <span style="color: #fb8c0a; font-size: 18px; font-weight: 800;">Total: ${formatCurrency(order.total)}</span>
        </div>
      </div>

      <div style="text-align: center; margin-top: 24px;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/admin/orders/${order.id}" 
           style="display: inline-block; background: #fb8c0a; color: white; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 600; text-decoration: none;">
          View Order in Admin →
        </a>
      </div>
    </div>
  </div>
</body>
</html>
  `;

  try {
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'orders@fresheats.com',
      to: process.env.ADMIN_EMAIL,
      subject: `🛒 New Order: ${order.order_number} — ${formatCurrency(order.total)}`,
      html,
    });
    return { success: true, data: result };
  } catch (error) {
    console.error('Failed to send admin email:', error);
    return { success: false, error };
  }
}
