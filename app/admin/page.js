'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, ShoppingBag, Package, Users, RefreshCw, ArrowRight } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { formatCurrency, formatDate, getStatusBadgeClass, ORDER_STATUS } from '@/lib/utils';

export default function AdminDashboard() {
  const { getAuthHeader } = useAdminAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/stats', { headers: getAuthHeader() });
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  const cards = stats
    ? [
        { label: 'Total Revenue', value: formatCurrency(stats.total_revenue), icon: TrendingUp, color: 'brand' },
        { label: 'Total Orders', value: stats.total_orders, icon: ShoppingBag, color: 'blue' },
        { label: 'Products', value: stats.total_products, icon: Package, color: 'purple' },
        { label: "Today's Orders", value: stats.todays_orders?.length || 0, icon: Users, color: 'green' },
      ]
    : [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white text-2xl font-bold">Dashboard</h2>
          <p className="text-gray-500 text-sm">Welcome back! Here's what's happening today.</p>
        </div>
        <button onClick={fetchStats} disabled={loading} className="btn-secondary flex items-center gap-2 text-sm py-2">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-5 h-28 animate-pulse">
              <div className="h-4 bg-dark-700 rounded w-1/2 mb-3" />
              <div className="h-8 bg-dark-700 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-5 hover:border-brand-500/30 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <p className="text-gray-500 text-xs uppercase tracking-widest">{label}</p>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-brand-500/10`}>
                  <Icon size={16} className="text-brand-400" />
                </div>
              </div>
              <p className="text-white text-2xl font-bold">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Status breakdown */}
      {stats && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="text-white font-semibold mb-4">Orders by Status</h3>
            <div className="space-y-3">
              {Object.entries(ORDER_STATUS).map(([key, { label }]) => {
                const count = stats.status_counts?.[key] || 0;
                const total = stats.total_orders || 1;
                return (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-400">{label}</span>
                      <span className="text-white font-semibold">{count}</span>
                    </div>
                    <div className="h-1.5 bg-dark-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-500 rounded-full transition-all"
                        style={{ width: `${(count / total) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent orders */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold">Today's Orders</h3>
              <Link href="/admin/orders" className="text-brand-400 text-sm hover:text-brand-300 flex items-center gap-1">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            {stats.todays_orders?.length > 0 ? (
              <div className="space-y-3">
                {stats.todays_orders.slice(0, 6).map((order) => (
                  <Link
                    key={order.id}
                    href={`/admin/orders/${order.id}`}
                    className="flex items-center justify-between p-3 bg-dark-700 hover:bg-dark-600 rounded-xl transition-colors"
                  >
                    <div>
                      <p className="text-white text-sm font-mono">{order.order_number}</p>
                      <p className="text-gray-500 text-xs">{order.customer_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white text-sm font-semibold">{formatCurrency(order.total)}</p>
                      <span className={`badge text-xs ${getStatusBadgeClass(order.status)}`}>
                        {ORDER_STATUS[order.status]?.label}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-center py-8">No orders today yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
