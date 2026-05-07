import { cn } from '@/lib/utils';

interface CouponBadgeProps {
  remaining: number;
  total: number;
}

export function CouponBadge({ remaining, total }: CouponBadgeProps) {
  const isLow = remaining <= 3;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        isLow
          ? 'bg-orange-100 text-orange-700'
          : 'bg-blue-100 text-primary',
      )}
    >
      <span>🎟️</span>
      <span>
        {remaining}/{total}
      </span>
    </span>
  );
}
