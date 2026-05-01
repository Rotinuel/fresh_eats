'use client';

import Image from 'next/image';
import { Plus, Star } from 'lucide-react';
import { useCartStore } from '@/hooks/useCart';
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function ProductCard({ product }) {
  const { addItem, items } = useCartStore();
  const inCart = items.find((i) => i.id === product.id);

  const handleAdd = () => {
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      unit: product.unit,
    });
    toast.success(`${product.name} added to cart!`);
  };

  return (
    <div className="card group hover:border-brand-500/40 transition-all duration-300 hover:-translate-y-1">
      {/* Image */}
      <div className="relative h-44 overflow-hidden bg-dark-700">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="flex items-center justify-center h-full text-5xl">
            🍽️
          </div>
        )}
        {product.original_price && product.original_price > product.price && (
          <div className="absolute top-2 left-2 bg-brand-500 text-white text-xs font-bold px-2 py-1 rounded-lg">
            -{Math.round(((product.original_price - product.price) / product.original_price) * 100)}%
          </div>
        )}
        {product.is_featured && (
          <div className="absolute top-2 right-2 bg-yellow-500/90 text-white text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1">
            <Star size={10} className="fill-white" /> Featured
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-white mb-1 truncate">{product.name}</h3>
        {product.description && (
          <p className="text-gray-500 text-xs mb-3 line-clamp-2">{product.description}</p>
        )}

        <div className="flex items-center justify-between mt-auto">
          <div>
            <div className="text-brand-400 font-bold text-lg">{formatCurrency(product.price)}</div>
            {product.original_price && product.original_price > product.price && (
              <div className="text-gray-600 text-xs line-through">{formatCurrency(product.original_price)}</div>
            )}
          </div>

          <button
            onClick={handleAdd}
            className="flex items-center gap-1.5 bg-brand-500 hover:bg-brand-600 active:scale-95 text-white text-sm font-semibold px-3 py-2 rounded-xl transition-all duration-200"
          >
            <Plus size={14} />
            {inCart ? `Add (${inCart.quantity})` : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}
