import { cn, getStatusBadgeClass, ORDER_STATUS, PAYMENT_STATUS } from '@/lib/utils';

export function OrderStatusBadge({ status }) {
  return (
    <span className={cn('badge', getStatusBadgeClass(status))}>
      {ORDER_STATUS[status]?.label || status}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  return (
    <span className={cn('badge', getStatusBadgeClass(status))}>
      {PAYMENT_STATUS[status]?.label || status}
    </span>
  );
}
