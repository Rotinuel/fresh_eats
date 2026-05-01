import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Spinner({ size = 20, className }) {
  return <Loader2 size={size} className={cn('animate-spin text-brand-400', className)} />;
}

export function PageLoader({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
      <Spinner size={36} />
      <p className="text-gray-500 text-sm">{message}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card h-72 animate-pulse">
      <div className="h-44 bg-dark-700" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-dark-700 rounded w-3/4" />
        <div className="h-3 bg-dark-700 rounded w-1/2" />
        <div className="h-8 bg-dark-700 rounded w-full mt-2" />
      </div>
    </div>
  );
}
