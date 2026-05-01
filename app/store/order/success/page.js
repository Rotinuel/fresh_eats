'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Loader2, XCircle, MessageCircle, Copy } from 'lucide-react';
import { useCartStore } from '@/hooks/useCart';
import { formatCurrency, formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { clearCart } = useCartStore();
  const reference = searchParams.get('reference') || searchParams.get('ref');

  const [state, setState] = useState('loading');
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (!reference) {
      setState('error');
      return;
    }

    fetch(`/api/paystack/verify?reference=${reference}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.order) {
          setOrder(data.order);
          setState('success');
          clearCart();
        } else {
          setState('error');
        }
      })
      .catch(() => setState('error'));
  }, [reference]);

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.order_number);
    toast.success('Order ID copied!');
  };

  if (state === 'loading') {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <Loader2 size={40} className="animate-spin text-brand-500 mb-4" />
        <p className="text-gray-400">Verifying your payment...</p>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <XCircle size={60} className="text-red-400 mx-auto mb-6" />
        <h2 className="font-display text-3xl font-bold text-white mb-3">Payment Issue</h2>
        <p className="text-gray-400 mb-8">We couldn't verify your payment. Please contact support with your reference: <span className="text-brand-400 font-mono">{reference}</span></p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/menu" className="btn-secondary">Back to Menu</Link>
          <Link href="/order/track" className="btn-primary">Track Order</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      {/* Success header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-500/10 mb-4">
          <CheckCircle2 size={48} className="text-green-400" />
        </div>
        <h1 className="font-display text-4xl font-bold text-white mb-2">Order Placed!</h1>
        <p className="text-gray-400">Your payment was successful. We're preparing your order!</p>
      </div>

      {/* Order ID */}
      <div className="card p-6 mb-6 text-center border-brand-500/30">
        <p className="text-gray-500 text-sm mb-2">Your Order ID</p>
        <div className="flex items-center justify-center gap-3">
          <p className="font-mono text-2xl font-bold text-brand-400 tracking-wider">{order.order_number}</p>
          <button onClick={copyOrderId} className="text-gray-500 hover:text-brand-400 transition-colors">
            <Copy size={16} />
          </button>
        </div>
        <p className="text-gray-600 text-xs mt-2">A confirmation has been sent to your email</p>
      </div>

      {/* Order details */}
      {order.items?.length > 0 && (
        <div className="card p-5 mb-6">
          <h3 className="text-white font-semibold mb-4">Order Items</h3>
          <div className="space-y-2 mb-4">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-gray-400">{item.name} ×{item.quantity}</span>
                <span className="text-white">{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-dark-600 pt-3 flex justify-between font-bold">
            <span className="text-white">Total Paid</span>
            <span className="text-brand-400">{formatCurrency(order.total)}</span>
          </div>
        </div>
      )}

      {/* What's next */}
      <div className="card p-5 mb-6">
        <h3 className="text-white font-semibold mb-4">What happens next?</h3>
        <div className="space-y-3">
          {[
            { icon: '✅', text: 'Order confirmed & being prepared' },
            { icon: '👨‍🍳', text: 'Our kitchen is cooking your meal fresh' },
            { icon: '🛵', text: 'Rider will pick up and deliver to you' },
            { icon: '📱', text: 'You\'ll get WhatsApp updates on delivery' },
          ].map(({ icon, text }, i) => (
            <div key={i} className="flex items-center gap-3 text-sm text-gray-400">
              <span className="text-base">{icon}</span>
              {text}
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-3">
        <Link href="/order/track" className="btn-primary w-full flex items-center justify-center gap-2">
          Track My Order
        </Link>
        <Link href="/menu" className="btn-secondary w-full flex items-center justify-center">
          Order More Food
        </Link>
        <a
          href={`https://wa.me/${(process.env.NEXT_PUBLIC_WHATSAPP || '2348012345678').replace('+', '')}?text=Hi! I just placed order ${order.order_number}. Can I get an update?`}
          target="_blank"
          rel="noreferrer"
          className="w-full flex items-center justify-center gap-2 bg-green-600/10 hover:bg-green-600/20 border border-green-600/30 text-green-400 font-semibold py-3 px-6 rounded-xl transition-all text-sm"
        >
          <MessageCircle size={16} /> Contact via WhatsApp
        </a>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 size={40} className="animate-spin text-brand-500" />
      </div>
    }>
      <OrderSuccessContent />
    </Suspense>
  );
}
