'use client';

import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { formatCurrency, formatDate, ORDER_STATUS, getStatusBadgeClass } from '@/lib/utils';

const STEPS = [
  { key: 'pending', label: 'Order Received', icon: '📋' },
  { key: 'confirmed', label: 'Confirmed', icon: '✅' },
  { key: 'preparing', label: 'Preparing', icon: '👨‍🍳' },
  { key: 'out_for_delivery', label: 'On the Way', icon: '🛵' },
  { key: 'delivered', label: 'Delivered', icon: '🎉' },
];

export default function TrackOrderPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError('');
    setOrder(null);

    try {
      // Search by order number
      const res = await fetch(`/api/orders/track?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();

      if (data.order) {
        setOrder(data.order);
      } else {
        setError('Order not found. Please check your Order ID and try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const currentStepIndex = order
    ? order.status === 'cancelled'
      ? -1
      : STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <p className="text-brand-400 text-sm font-medium uppercase tracking-widest mb-2">Track your order</p>
        <h1 className="font-display text-4xl font-bold text-white">Where's My Food?</h1>
        <p className="text-gray-500 mt-3">Enter your Order ID to get real-time status updates</p>
      </div>

      {/* Search */}
      <form onSubmit={handleTrack} className="flex gap-3 mb-8">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter Order ID (e.g. FE-ABC123-DEF4)"
          className="input-field flex-1"
        />
        <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2 whitespace-nowrap">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
          Track
        </button>
      </form>

      {error && (
        <div className="card p-4 border-red-500/30 bg-red-500/5 text-red-400 text-sm text-center mb-6">
          {error}
        </div>
      )}

      {order && (
        <div className="space-y-6 animate-fade-up">
          {/* Order header */}
          <div className="card p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-gray-500 text-xs uppercase tracking-widest mb-1">Order ID</p>
                <p className="font-mono text-brand-400 font-bold text-xl">{order.order_number}</p>
                <p className="text-gray-600 text-xs mt-1">{formatDate(order.created_at)}</p>
              </div>
              <span className={`badge ${getStatusBadgeClass(order.status)}`}>
                {ORDER_STATUS[order.status]?.label || order.status}
              </span>
            </div>
            <div className="text-sm text-gray-400">
              <p><span className="text-gray-600">Customer:</span> {order.customer_name}</p>
              <p><span className="text-gray-600">Delivering to:</span> {order.delivery_address}, {order.delivery_city}</p>
              <p><span className="text-gray-600">Total:</span> <span className="text-white font-semibold">{formatCurrency(order.total)}</span></p>
            </div>
          </div>

          {/* Progress steps */}
          {order.status !== 'cancelled' && (
            <div className="card p-6">
              <h3 className="text-white font-semibold mb-6">Delivery Progress</h3>
              <div className="relative">
                {/* Progress line */}
                <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-dark-600" />
                <div
                  className="absolute left-5 top-0 w-0.5 bg-brand-500 transition-all duration-700"
                  style={{ height: `${Math.min(100, (currentStepIndex / (STEPS.length - 1)) * 100)}%` }}
                />

                <div className="space-y-6">
                  {STEPS.map((step, idx) => {
                    const done = idx <= currentStepIndex;
                    const active = idx === currentStepIndex;
                    return (
                      <div key={step.key} className="flex items-center gap-4 relative">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center text-lg z-10 transition-all ${
                            done
                              ? active
                                ? 'bg-brand-500 ring-4 ring-brand-500/20'
                                : 'bg-brand-500/20 border border-brand-500'
                              : 'bg-dark-700 border border-dark-600'
                          }`}
                        >
                          {step.icon}
                        </div>
                        <div>
                          <p className={`font-medium text-sm ${done ? 'text-white' : 'text-gray-600'}`}>
                            {step.label}
                          </p>
                          {active && (
                            <p className="text-brand-400 text-xs mt-0.5 flex items-center gap-1">
                              <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand-400 animate-ping" />
                              Current status
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {order.status === 'cancelled' && (
            <div className="card p-6 border-red-500/20 bg-red-500/5 text-center">
              <p className="text-red-400 text-4xl mb-2">❌</p>
              <p className="text-red-400 font-semibold">Order Cancelled</p>
              <p className="text-gray-500 text-sm mt-1">Please contact us for a refund if you were charged.</p>
            </div>
          )}

          {/* Items */}
          {order.items?.length > 0 && (
            <div className="card p-5">
              <h3 className="text-white font-semibold mb-4">Items Ordered</h3>
              <div className="space-y-2">
                {order.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-400">{item.name} ×{item.quantity}</span>
                    <span className="text-white">{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
