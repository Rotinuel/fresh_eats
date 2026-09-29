'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCartStore } from '@/hooks/useCart';
import { formatCurrency } from '@/lib/utils';
import { useStoreSettings } from '@/hooks/useStoreSettings';

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart } = useCartStore();
  const { deliveryFee } = useStoreSettings();
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = subtotal + (items.length ? deliveryFee : 0);

  if (!items.length) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-7xl mb-6">🛒</div>
        <h2 className="font-display text-3xl font-bold text-white mb-3">Your cart is empty</h2>
        <p className="text-gray-500 mb-8">Add some delicious items from our menu to get started.</p>
        <Link href="/menu" className="btn-primary inline-flex items-center gap-2">
          Browse Menu <ArrowRight size={18} />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl font-bold text-white">Your Cart</h1>
        <button onClick={clearCart} className="text-red-400 hover:text-red-300 text-sm flex items-center gap-1 transition-colors">
          <Trash2 size={14} /> Clear all
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Items */}
        <div className="md:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.id} className="card p-4 flex items-center gap-4">
              <div className="w-16 h-16 bg-dark-700 rounded-xl flex-shrink-0 flex items-center justify-center text-3xl overflow-hidden">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                ) : '🍽️'}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold truncate">{item.name}</h3>
                <p className="text-brand-400 font-bold">{formatCurrency(item.price)}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  className="w-8 h-8 bg-dark-700 hover:bg-dark-600 rounded-lg flex items-center justify-center text-white transition-colors"
                >
                  <Minus size={14} />
                </button>
                <span className="w-8 text-center text-white font-semibold">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  className="w-8 h-8 bg-dark-700 hover:bg-brand-500 rounded-lg flex items-center justify-center text-white transition-colors"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="text-right min-w-[80px]">
                <p className="text-white font-bold">{formatCurrency(item.price * item.quantity)}</p>
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-red-400 hover:text-red-300 mt-1 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="md:col-span-1">
          <div className="card p-6 sticky top-24">
            <h3 className="text-white font-semibold text-lg mb-4">Order Summary</h3>
            <div className="space-y-3 text-sm mb-6">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal ({items.length} items)</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Delivery Fee</span>
                <span>{formatCurrency(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-white font-bold text-base pt-3 border-t border-dark-600">
                <span>Total</span>
                <span className="text-brand-400">{formatCurrency(total)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="btn-primary w-full flex items-center justify-center gap-2 text-base"
            >
              <ShoppingBag size={18} /> Proceed to Checkout
            </Link>

            <Link href="/menu" className="block text-center text-gray-500 hover:text-gray-300 text-sm mt-4 transition-colors">
              ← Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
