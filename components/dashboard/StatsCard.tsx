import { cn } from '@/lib/utils/cn'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface StatsCardProps {
  title: string
  value: string
  subtitle?: string
  trend?: number        // positive or negative percentage
  trendLabel?: string
  icon?: React.ReactNode
  iconBg?: string
  valueClass?: string
  className?: string
  badge?: React.ReactNode
  footer?: React.ReactNode
}

export function StatsCard({
  title,
  value,
  subtitle,
  trend,
  trendLabel,
  icon,
  iconBg = 'bg-accent-blue/15',
  valueClass,
  className,
  badge,
  footer,
}: StatsCardProps) {
  const hasTrend = trend !== undefined

  return (
    <div
      className={cn(
        'bg-card border border-border rounded-xl p-4 shadow-card hover:border-border-subtle transition-all duration-200 flex flex-col gap-2',
        className
      )}
    >
      {/* Top row: icon + title */}
      <div className="flex items-center justify-between">
        {icon && (
          <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', iconBg)}>
            {icon}
          </div>
        )}
        {badge && <div>{badge}</div>}
      </div>

      {/* Title */}
      <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">{title}</p>

      {/* Value */}
      <p className={cn('text-2xl font-bold font-num leading-tight', valueClass ?? 'text-text-primary')}>
        {value}
      </p>

      {/* Subtitle / trend */}
      <div className="flex items-center justify-between gap-2 min-h-[16px]">
        {subtitle && (
          <p className="text-xs text-text-secondary truncate">{subtitle}</p>
        )}
        {hasTrend && (
          <div
            className={cn(
              'flex items-center gap-1 text-xs font-medium flex-shrink-0 px-1.5 py-0.5 rounded',
              trend! > 0
                ? 'text-accent-green bg-accent-green/10'
                : trend! < 0
                ? 'text-accent-red bg-accent-red/10'
                : 'text-text-muted bg-border/40'
            )}
          >
            {trend! > 0 ? (
              <TrendingUp className="w-3 h-3" />
            ) : trend! < 0 ? (
              <TrendingDown className="w-3 h-3" />
            ) : (
              <Minus className="w-3 h-3" />
            )}
            <span>
              {trend! > 0 ? '+' : ''}{trend!.toFixed(1)}%
              {trendLabel ? ` ${trendLabel}` : ''}
            </span>
          </div>
        )}
      </div>

      {footer && (
        <div className="pt-2 border-t border-border">
          {footer}
        </div>
      )}
    </div>
  )
}
