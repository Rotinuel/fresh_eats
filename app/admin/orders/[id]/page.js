'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Loader2, CheckCircle2, MessageCircle,
  Mail, Phone, MapPin } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { formatCurrency, formatDate, getStatusBadgeClass, ORDER_STATUS, PAYMENT_STATUS } from '@/lib/utils';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = [
  'pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'
];

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const { getAuthHeader } = useAdminAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const fetchOrder = async () => {
    try {
      const res = await fetch(`/api/orders/${id}`, { headers: getAuthHeader() });
      const data = await res.json();
      if (data.order) {
        setOrder(data.order);
        setNewStatus(data.order.status);
        setAdminNotes(data.order.admin_notes || '');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrder(); }, [id]);

  const updateOrder = async () => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ status: newStatus, admin_notes: adminNotes }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        toast.success('Order updated!');
      } else {
        toast.error('Update failed');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={32} className="animate-spin text-brand-500" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Order not found</p>
        <Link href="/admin/orders" className="btn-primary mt-4 inline-flex">Back to Orders</Link>
      </div>
    );
  }

  const whatsappMsg = encodeURIComponent(
    `Hi ${order.customer_name}! Your FreshEats order ${order.order_number} is ${ORDER_STATUS[order.status]?.label}. 🍽️`
  );
  const customerWA = order.customer_phone?.replace(/\s/g, '').replace(/^0/, '+234');

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/orders" className="text-gray-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h2 className="text-white text-xl font-bold font-mono">{order.order_number}</h2>
          <p className="text-gray-500 text-sm">{formatDate(order.created_at)}</p>
        </div>
        <div className="ml-auto flex gap-2">
          <span className={`badge ${getStatusBadgeClass(order.status)}`}>
            {ORDER_STATUS[order.status]?.label}
          </span>
          <span className={`badge ${getStatusBadgeClass(order.payment_status)}`}>
            {PAYMENT_STATUS[order.payment_status]?.label}
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Left: Customer + Items */}
        <div className="md:col-span-2 space-y-6">
          {/* Customer info */}
          <div className="card p-6">
            <h3 className="text-white font-semibold mb-4">Customer Details</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 bg-dark-700 rounded-lg flex items-center justify-center">
                  <span className="text-gray-400 text-xs">👤</span>
                </div>
                <div>
                  <p className="text-white font-medium">{order.customer_name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 bg-dark-700 rounded-lg flex items-center justify-center">
                  <Mail size={14} className="text-gray-400" />
                </div>
                <a href={`mailto:${order.customer_email}`} className="text-brand-400 hover:text-brand-300">
                  {order.customer_email}
                </a>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 bg-dark-700 rounded-lg flex items-center justify-center">
                  <Phone size={14} className="text-gray-400" />
                </div>
                <a href={`tel:${order.customer_phone}`} className="text-white">
                  {order.customer_phone}
                </a>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <div className="w-8 h-8 bg-dark-700 rounded-lg flex items-center justify-center flex-shrink-0">
                  <MapPin size={14} className="text-gray-400" />
                </div>
                <p className="text-gray-400">
                  {order.delivery_address}, {order.delivery_city}, {order.delivery_state}
                </p>
              </div>
              {order.delivery_notes && (
                <div className="bg-dark-700 rounded-xl p-3 text-sm text-gray-400">
                  <p className="text-xs text-gray-600 mb-1">Delivery Notes:</p>
                  {order.delivery_notes}
                </div>
              )}
            </div>

            {/* Contact buttons */}
            <div className="flex gap-2 mt-4">
              <a
                href={`https://wa.me/${customerWA?.replace('+', '')}?text=${whatsappMsg}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 bg-green-600/10 hover:bg-green-600/20 border border-green-600/30 text-green-400 text-sm font-medium px-3 py-2 rounded-xl transition-all"
              >
                <MessageCircle size={15} /> WhatsApp
              </a>
              <a
                href={`mailto:${order.customer_email}`}
                className="flex items-center gap-2 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/30 text-blue-400 text-sm font-medium px-3 py-2 rounded-xl transition-all"
              >
                <Mail size={15} /> Email
              </a>
            </div>
          </div>

          {/* Order items */}
          <div className="card p-6">
            <h3 className="text-white font-semibold mb-4">Order Items</h3>
            <div className="space-y-3 mb-4">
              {order.items?.map((item, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-dark-600 rounded-lg flex items-center justify-center text-xl">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover rounded-lg" />
                      ) : '🍽️'}
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">{item.name}</p>
                      <p className="text-gray-500 text-xs">×{item.quantity} @ {formatCurrency(item.price)}</p>
                    </div>
                  </div>
                  <p className="text-white font-semibold">{formatCurrency(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-dark-600 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal</span><span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Delivery</span><span>{formatCurrency(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between text-white font-bold text-base">
                <span>Total</span><span className="text-brand-400">{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="space-y-6">
          {/* Update status */}
          <div className="card p-5">
            <h3 className="text-white font-semibold mb-4">Update Order</h3>
            <div className="space-y-3">
              <div>
                <label className="label text-xs">Order Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="input-field text-sm"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{ORDER_STATUS[s]?.label || s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label text-xs">Admin Notes</label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Internal notes about this order..."
                  rows={3}
                  className="input-field text-sm resize-none"
                />
              </div>
              <button
                onClick={updateOrder}
                disabled={updating}
                className="btn-primary w-full flex items-center justify-center gap-2 text-sm"
              >
                {updating ? (
                  <><Loader2 size={16} className="animate-spin" /> Saving...</>
                ) : (
                  <><CheckCircle2 size={16} /> Save Changes</>
                )}
              </button>
            </div>
          </div>

          {/* Payment info */}
          <div className="card p-5">
            <h3 className="text-white font-semibold mb-3">Payment Info</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className={`badge text-xs ${getStatusBadgeClass(order.payment_status)}`}>
                  {PAYMENT_STATUS[order.payment_status]?.label}
                </span>
              </div>
              {order.payment_reference && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Reference</span>
                  <span className="text-white font-mono text-xs">{order.payment_reference}</span>
                </div>
              )}
              {order.paystack_transaction_id && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Paystack ID</span>
                  <span className="text-white font-mono text-xs">{order.paystack_transaction_id}</span>
                </div>
              )}
            </div>
          </div>

          {/* Notifications status */}
          <div className="card p-5">
            <h3 className="text-white font-semibold mb-3">Notifications</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Email sent</span>
                <span className={order.email_notified ? 'text-green-400' : 'text-gray-600'}>
                  {order.email_notified ? '✅ Sent' : '⏳ Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">WhatsApp sent</span>
                <span className={order.whatsapp_notified ? 'text-green-400' : 'text-gray-600'}>
                  {order.whatsapp_notified ? '✅ Sent' : '⏳ Pending'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
