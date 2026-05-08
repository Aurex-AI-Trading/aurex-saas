import { format, formatDistanceToNow, parseISO, differenceInSeconds, differenceInMinutes, differenceInHours } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'

// ── Currency ─────────────────────────────────────────────────

const ZAR_FORMATTER = new Intl.NumberFormat('en-ZA', {
  style: 'currency',
  currency: 'ZAR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatCurrency(value: number, currency = 'ZAR'): string {
  if (currency === 'ZAR') return ZAR_FORMATTER.format(value)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(value)
}

export function formatCurrencyCompact(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `R${(value / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `R${(value / 1_000).toFixed(2)}K`
  return `R${value.toFixed(2)}`
}

// ── P&L ──────────────────────────────────────────────────────

export function formatPnl(value: number): string {
  const sign = value >= 0 ? '+' : ''
  return `${sign}${ZAR_FORMATTER.format(value)}`
}

export function getPnlClass(value: number): string {
  if (value > 0) return 'text-accent-green'
  if (value < 0) return 'text-accent-red'
  return 'text-text-secondary'
}

export function getPnlBgClass(value: number): string {
  if (value > 0) return 'bg-accent-green/10 text-accent-green'
  if (value < 0) return 'bg-accent-red/10 text-accent-red'
  return 'bg-gray-700/40 text-text-secondary'
}

// ── Percentage ───────────────────────────────────────────────

export function formatPercent(value: number, decimals = 2): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`
}

export function formatPercentPlain(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)}%`
}

// ── Numbers ──────────────────────────────────────────────────

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-ZA', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatLots(value: number): string {
  return value.toFixed(2)
}

export function formatPips(value: number): string {
  const sign = value >= 0 ? '+' : ''
  return `${sign}${value.toFixed(1)} pips`
}

export function formatPrice(value: number, digits = 5): string {
  return value.toFixed(digits)
}

// ── Dates ────────────────────────────────────────────────────

export function formatDate(dateStr: string, fmt = 'dd MMM yyyy'): string {
  try {
    return format(parseISO(dateStr), fmt)
  } catch {
    return dateStr
  }
}

export function formatDateTime(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy HH:mm:ss')
  } catch {
    return dateStr
  }
}

export function formatTime(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'HH:mm:ss')
  } catch {
    return dateStr
  }
}

export function formatRelativeTime(dateStr: string): string {
  try {
    return formatDistanceToNow(parseISO(dateStr), { addSuffix: true })
  } catch {
    return dateStr
  }
}

export function formatSASTTime(): string {
  const now = new Date()
  const sast = toZonedTime(now, 'Africa/Johannesburg')
  return format(sast, 'HH:mm:ss')
}

// ── Duration ─────────────────────────────────────────────────

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}m ${s}s`
  }
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return `${h}h ${m}m`
}

export function formatUptime(startedAt: string | null): string {
  if (!startedAt) return '—'
  const secs = differenceInSeconds(new Date(), parseISO(startedAt))
  return formatDuration(secs)
}

// ── Tier ─────────────────────────────────────────────────────

export function getTierBadgeClass(tier: string | null): string {
  switch (tier) {
    case 'T1': return 'bg-accent-green/15 text-accent-green border border-accent-green/30'
    case 'T2': return 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30'
    case 'T3': return 'bg-accent-orange/15 text-accent-orange border border-accent-orange/30'
    default:   return 'bg-gray-700/40 text-text-secondary border border-gray-700'
  }
}

// ── Signal status ────────────────────────────────────────────

export function getSignalStatusClass(status: string): string {
  switch (status) {
    case 'executed': return 'bg-accent-green/15 text-accent-green border border-accent-green/30'
    case 'blocked':  return 'bg-accent-red/15 text-accent-red border border-accent-red/30'
    case 'pending':  return 'bg-accent-orange/15 text-accent-orange border border-accent-orange/30'
    case 'expired':  return 'bg-gray-700/40 text-text-secondary border border-gray-700'
    case 'cancelled': return 'bg-gray-700/40 text-text-secondary border border-gray-700'
    default: return 'bg-gray-700/40 text-text-secondary border border-gray-700'
  }
}

// ── Bot status ───────────────────────────────────────────────

export function getBotStatusClass(status: string): string {
  switch (status) {
    case 'running':  return 'text-accent-green'
    case 'stopped':  return 'text-text-secondary'
    case 'error':    return 'text-accent-red'
    case 'starting': return 'text-accent-orange'
    case 'stopping': return 'text-accent-orange'
    default: return 'text-text-secondary'
  }
}

// ── Score ─────────────────────────────────────────────────────

export function getScoreClass(score: number): string {
  if (score >= 80) return 'text-accent-green'
  if (score >= 65) return 'text-accent-blue'
  if (score >= 50) return 'text-accent-orange'
  return 'text-accent-red'
}

export function getScoreLabel(score: number): string {
  if (score >= 80) return 'Strong'
  if (score >= 65) return 'Good'
  if (score >= 50) return 'Moderate'
  return 'Weak'
}
