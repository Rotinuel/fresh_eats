'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Loader2, ArrowLeft, MessageCircle } from 'lucide-react';
import { useCartStore } from '@/hooks/useCart';
import { formatCurrency } from '@/lib/utils';
import { generateWhatsAppOrderLink } from '@/lib/whatsapp';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import toast from 'react-hot-toast';

const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT',
  'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi',
  'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo',
  'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

export default function CheckoutPage() {
  const router = useRouter();
  const { items, clearCart } = useCartStore();
  const { deliveryFee, minOrderAmount, storeOpen, whatsappNumber } = useStoreSettings();
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = subtotal + deliveryFee;
  const belowMinimum = subtotal < minOrderAmount;

  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    delivery_address: '',
    delivery_city: '',
    delivery_state: '',
    delivery_notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const update = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.customer_name.trim()) errs.customer_name = 'Name is required';
    if (!form.customer_email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) errs.customer_email = 'Valid email required';
    if (!form.customer_phone.trim()) errs.customer_phone = 'Phone is required';
    if (!form.delivery_address.trim()) errs.delivery_address = 'Address is required';
    if (!form.delivery_city.trim()) errs.delivery_city = 'City is required';
    if (!form.delivery_state) errs.delivery_state = 'State is required';
    return errs;
  };

  const handlePaystack = async () => {
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      toast.error('Please fill all required fields');
      return;
    }

    if (!items.length) {
      toast.error('Your cart is empty');
      return;
    }

    if (!storeOpen) {
      toast.error('Sorry, the store is currently closed.');
      return;
    }

    if (belowMinimum) {
      toast.error(`Minimum order is ${formatCurrency(minOrderAmount)}`);
      return;
    }

    setLoading(true);
    try {
      // Only IDs + quantities are sent; the server looks up prices and works out the total
      const orderData = {
        ...form,
        items: items.map(({ id, quantity }) => ({ id, quantity })),
      };

      const initRes = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_data: orderData,
        }),
      });

      const initData = await initRes.json();
      if (!initData.authorization_url) {
        throw new Error(initData.error || 'Payment initialization failed');
      }

      // Redirect to Paystack
      window.location.href = initData.authorization_url;
    } catch (error) {
      toast.error(error.message || 'Payment failed. Please try again.');
      setLoading(false);
    }
  };

  const handleWhatsAppOrder = () => {
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      toast.error('Please fill all required fields');
      return;
    }
    const link = generateWhatsAppOrderLink({ ...form, items, total }, whatsappNumber);
    window.open(link, '_blank');
  };

  if (!items.length) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-5xl mb-4">🛒</p>
        <h2 className="font-display text-2xl font-bold text-white mb-3">Your cart is empty</h2>
        <Link href="/menu" className="btn-primary inline-flex mt-4">Browse Menu</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <Link href="/cart" className="flex items-center gap-2 text-gray-400 hover:text-white text-sm mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to Cart
      </Link>

      <h1 className="font-display text-3xl font-bold text-white mb-8">Checkout</h1>

      <div className="grid md:grid-cols-5 gap-8">
        {/* Form */}
        <div className="md:col-span-3 space-y-6">
          <div className="card p-6">
            <h2 className="text-white font-semibold text-lg mb-5">Your Details</h2>
            <div className="space-y-4">
              <div>
                <label className="label">Full Name *</label>
                <input name="customer_name" value={form.customer_name} onChange={update}
                  placeholder="John Doe" className={`input-field ${errors.customer_name ? 'border-red-500' : ''}`} />
                {errors.customer_name && <p className="text-red-400 text-xs mt-1">{errors.customer_name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Email Address *</label>
                  <input name="customer_email" type="email" value={form.customer_email} onChange={update}
                    placeholder="john@email.com" className={`input-field ${errors.customer_email ? 'border-red-500' : ''}`} />
                  {errors.customer_email && <p className="text-red-400 text-xs mt-1">{errors.customer_email}</p>}
                </div>
                <div>
                  <label className="label">Phone Number *</label>
                  <input name="customer_phone" type="tel" value={form.customer_phone} onChange={update}
                    placeholder="08012345678" className={`input-field ${errors.customer_phone ? 'border-red-500' : ''}`} />
                  {errors.customer_phone && <p className="text-red-400 text-xs mt-1">{errors.customer_phone}</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-white font-semibold text-lg mb-5">Delivery Address</h2>
            <div className="space-y-4">
              <div>
                <label className="label">Street Address *</label>
                <input name="delivery_address" value={form.delivery_address} onChange={update}
                  placeholder="12 Victoria Island, Lagos" className={`input-field ${errors.delivery_address ? 'border-red-500' : ''}`} />
                {errors.delivery_address && <p className="text-red-400 text-xs mt-1">{errors.delivery_address}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">City *</label>
                  <input name="delivery_city" value={form.delivery_city} onChange={update}
                    placeholder="Lagos" className={`input-field ${errors.delivery_city ? 'border-red-500' : ''}`} />
                  {errors.delivery_city && <p className="text-red-400 text-xs mt-1">{errors.delivery_city}</p>}
                </div>
                <div>
                  <label className="label">State *</label>
                  <select name="delivery_state" value={form.delivery_state} onChange={update}
                    className={`input-field ${errors.delivery_state ? 'border-red-500' : ''}`}>
                    <option value="">Select state</option>
                    {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {errors.delivery_state && <p className="text-red-400 text-xs mt-1">{errors.delivery_state}</p>}
                </div>
              </div>

              <div>
                <label className="label">Delivery Notes (optional)</label>
                <textarea name="delivery_notes" value={form.delivery_notes} onChange={update}
                  placeholder="e.g. Ring the gate bell, apartment 4B..." rows={3}
                  className="input-field resize-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary + Payment */}
        <div className="md:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="text-white font-semibold text-lg mb-4">Order Summary</h2>
            <div className="space-y-3 mb-4">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-gray-400">{item.name} <span className="text-gray-600">×{item.quantity}</span></span>
                  <span className="text-white">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-dark-600 pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Delivery</span><span>{formatCurrency(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-white font-bold text-base pt-2 border-t border-dark-600">
                <span>Total</span>
                <span className="text-brand-400 text-lg">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          {/* Payment buttons */}
          <div className="card p-6 space-y-3">
            <h2 className="text-white font-semibold mb-2">Payment</h2>

            {!storeOpen && (
              <p className="text-red-400 text-sm">The store is currently closed and not taking orders.</p>
            )}
            {storeOpen && belowMinimum && (
              <p className="text-yellow-400 text-sm">
                Minimum order is {formatCurrency(minOrderAmount)}. Add {formatCurrency(minOrderAmount - subtotal)} more to check out.
              </p>
            )}

            <button
              onClick={handlePaystack}
              disabled={loading || !storeOpen || belowMinimum}
              className="btn-primary w-full flex items-center justify-center gap-2 text-base"
            >
              {loading ? (
                <><Loader2 size={18} className="animate-spin" /> Processing...</>
              ) : (
                <><ShieldCheck size={18} /> Pay {formatCurrency(total)} with Paystack</>
              )}
            </button>

            <div className="relative flex items-center gap-3">
              <div className="flex-1 border-t border-dark-600" />
              <span className="text-gray-600 text-xs">or</span>
              <div className="flex-1 border-t border-dark-600" />
            </div>

            <button
              onClick={handleWhatsAppOrder}
              className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 active:scale-95 text-sm"
            >
              <MessageCircle size={18} /> Order via WhatsApp
            </button>

            <p className="text-center text-gray-600 text-xs mt-2">
              🔒 Payments secured by Paystack
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
