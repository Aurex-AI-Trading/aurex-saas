import { cn } from '@/lib/utils/cn'

interface CardProps {
  children: React.ReactNode
  className?: string
  header?: React.ReactNode
  footer?: React.ReactNode
  glow?: 'green' | 'blue' | 'none'
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const glowStyles = {
  none:  '',
  green: 'hover:border-accent-green/30 hover:shadow-glow-green',
  blue:  'hover:border-accent-blue/30 hover:shadow-glow-blue',
}

const paddingStyles = {
  none: '',
  sm:   'p-3',
  md:   'p-5',
  lg:   'p-6',
}

export function Card({ children, className, header, footer, glow = 'none', padding = 'md' }: CardProps) {
  return (
    <div
      className={cn(
        'bg-card border border-border rounded-xl shadow-card transition-all duration-200',
        glowStyles[glow],
        className
      )}
    >
      {header && (
        <div className="px-5 py-4 border-b border-border">
          {header}
        </div>
      )}
      <div className={cn(paddingStyles[padding])}>{children}</div>
      {footer && (
        <div className="px-5 py-4 border-t border-border">
          {footer}
        </div>
      )}
    </div>
  )
}

interface CardHeaderProps {
  title: string
  subtitle?: string
  action?: React.ReactNode
  icon?: React.ReactNode
  className?: string
}

export function CardHeader({ title, subtitle, action, icon, className }: CardHeaderProps) {
  return (
    <div className={cn('flex items-center justify-between', className)}>
      <div className="flex items-center gap-2.5">
        {icon && (
          <div className="flex-shrink-0 text-text-secondary">
            {icon}
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
          {subtitle && <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  )
}
