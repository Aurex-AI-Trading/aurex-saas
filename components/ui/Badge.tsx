import { cn } from '@/lib/utils/cn'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'purple'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
  dot?: boolean
  size?: 'sm' | 'md'
}

const variantStyles: Record<BadgeVariant, string> = {
  success: 'bg-accent-green/15 text-accent-green border border-accent-green/30',
  danger:  'bg-accent-red/15 text-accent-red border border-accent-red/30',
  warning: 'bg-accent-orange/15 text-accent-orange border border-accent-orange/30',
  info:    'bg-accent-blue/15 text-accent-blue border border-accent-blue/30',
  neutral: 'bg-border/60 text-text-secondary border border-border',
  purple:  'bg-accent-purple/15 text-accent-purple border border-accent-purple/30',
}

const dotStyles: Record<BadgeVariant, string> = {
  success: 'bg-accent-green',
  danger:  'bg-accent-red',
  warning: 'bg-accent-orange',
  info:    'bg-accent-blue',
  neutral: 'bg-gray-500',
  purple:  'bg-accent-purple',
}

const sizeStyles = {
  sm: 'px-1.5 py-0.5 text-[10px]',
  md: 'px-2 py-0.5 text-xs',
}

export function Badge({ variant = 'neutral', children, className, dot, size = 'md' }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md font-medium',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {dot && (
        <span className={cn('w-1.5 h-1.5 rounded-full', dotStyles[variant])} />
      )}
      {children}
    </span>
  )
}
