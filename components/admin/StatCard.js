import { cn } from '@/lib/utils';

export function StatCard({ label, value, icon: Icon, change, loading }) {
  if (loading) {
    return (
      <div className="card p-5 h-28 animate-pulse">
        <div className="h-3 bg-dark-700 rounded w-1/2 mb-4" />
        <div className="h-8 bg-dark-700 rounded w-2/3" />
      </div>
    );
  }

  return (
    <div className="card p-5 hover:border-brand-500/20 transition-all duration-200">
      <div className="flex items-start justify-between mb-3">
        <p className="text-gray-500 text-xs uppercase tracking-widest font-medium">{label}</p>
        {Icon && (
          <div className="w-9 h-9 rounded-xl bg-brand-500/10 flex items-center justify-center flex-shrink-0">
            <Icon size={16} className="text-brand-400" />
          </div>
        )}
      </div>
      <p className="text-white text-2xl font-bold tracking-tight">{value}</p>
      {change !== undefined && (
        <p className={cn('text-xs mt-1', change >= 0 ? 'text-green-400' : 'text-red-400')}>
          {change >= 0 ? '↑' : '↓'} {Math.abs(change)}% vs last week
        </p>
      )}
    </div>
  );
}
