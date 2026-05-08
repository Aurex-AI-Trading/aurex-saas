'use client'

import { ArrowUpRight, ArrowDownRight, RefreshCw, Zap } from 'lucide-react'
import { useRealtimeSignals } from '@/lib/hooks/useRealtime'
import { formatRelativeTime, getTierBadgeClass, getSignalStatusClass } from '@/lib/utils/format'
import { cn } from '@/lib/utils/cn'

interface LiveSignalsProps {
  userId: string
}

export function LiveSignals({ userId }: LiveSignalsProps) {
  const { signals, loading, refetch } = useRealtimeSignals(userId)

  // Show latest 10
  const displayed = signals.slice(0, 10)

  return (
    <div className="bg-card border border-border rounded-xl shadow-card flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-accent-blue/15 rounded-lg flex items-center justify-center">
            <Zap className="w-4 h-4 text-accent-blue" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Live Top Signals</h3>
            <p className="text-xs text-text-muted">Real-time signal feed</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-xs text-accent-green">
            <span className="status-dot-green w-1.5 h-1.5" />
            LIVE
          </span>
          <button
            onClick={refetch}
            className="p-1.5 rounded-md hover:bg-white/5 text-text-muted hover:text-text-secondary transition-all"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tier legend */}
      <div className="px-5 py-2 border-b border-border/50 flex items-center gap-3 text-xs text-text-muted">
        <span>Thresholds:</span>
        <span className="text-accent-green font-medium">T1 ≥80</span>
        <span className="text-accent-blue font-medium">T2 ≥65</span>
        <span className="text-accent-orange font-medium">T3 ≥50</span>
      </div>

      {/* Table header */}
      <div className="grid grid-cols-[1fr_80px_60px_68px_100px_110px] gap-2 px-5 py-2.5 text-[10px] font-medium text-text-muted uppercase tracking-wider border-b border-border/50">
        <span>Symbol</span>
        <span>Direction</span>
        <span className="text-right">Score</span>
        <span className="text-right">Conf.</span>
        <span className="text-center">Tier</span>
        <span className="text-center">Status</span>
      </div>

      {/* Rows */}
      <div className="flex-1 divide-y divide-border/30 overflow-y-auto max-h-80">
        {loading ? (
          <div className="flex items-center justify-center h-32 text-text-muted text-sm">
            Loading signals…
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-text-muted">
            <Zap className="w-8 h-8 opacity-20 mb-2" />
            <p className="text-sm">No signals yet</p>
            <p className="text-xs mt-0.5">Signals will appear when the bot scans</p>
          </div>
        ) : (
          displayed.map((signal) => (
            <div
              key={signal.id}
              className="grid grid-cols-[1fr_80px_60px_68px_100px_110px] gap-2 px-5 py-3 items-center hover:bg-white/[0.02] transition-colors"
            >
              {/* Symbol + time */}
              <div>
                <p className="text-sm font-semibold text-text-primary">{signal.symbol}</p>
                <p className="text-[10px] text-text-muted">{formatRelativeTime(signal.created_at)}</p>
              </div>

              {/* Direction */}
              <div className="flex items-center gap-1">
                {signal.direction === 'BUY' ? (
                  <ArrowUpRight className="w-4 h-4 text-accent-green flex-shrink-0" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 text-accent-red flex-shrink-0" />
                )}
                <span
                  className={cn(
                    'text-xs font-semibold',
                    signal.direction === 'BUY' ? 'text-accent-green' : 'text-accent-red'
                  )}
                >
                  {signal.direction}
                </span>
              </div>

              {/* Score */}
              <div className="text-right">
                <span
                  className={cn(
                    'text-sm font-bold font-num',
                    (signal.score ?? 0) >= 80
                      ? 'text-accent-green'
                      : (signal.score ?? 0) >= 65
                      ? 'text-accent-blue'
                      : 'text-accent-orange'
                  )}
                >
                  {signal.score?.toFixed(0) ?? '—'}
                </span>
              </div>

              {/* Confidence */}
              <div className="text-right">
                <span className="text-sm font-num text-text-secondary">
                  {signal.confidence?.toFixed(0) ?? '—'}%
                </span>
              </div>

              {/* Tier */}
              <div className="flex justify-center">
                {signal.tier ? (
                  <span className={cn('badge text-[10px]', getTierBadgeClass(signal.tier))}>
                    {signal.tier}
                  </span>
                ) : (
                  <span className="text-text-muted text-xs">—</span>
                )}
              </div>

              {/* Status */}
              <div className="flex flex-col items-center gap-0.5">
                <span
                  className={cn(
                    'badge text-[10px] uppercase font-bold',
                    getSignalStatusClass(signal.status)
                  )}
                >
                  {signal.status}
                </span>
                {signal.rejection_reason && (
                  <span
                    className="text-[9px] text-text-muted text-center leading-tight max-w-[100px] truncate"
                    title={signal.rejection_reason}
                  >
                    {signal.rejection_reason}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {signals.length > 10 && (
        <div className="px-5 py-3 border-t border-border text-center">
          <a href="/dashboard/signals" className="text-xs text-accent-blue hover:underline">
            View all {signals.length} signals →
          </a>
        </div>
      )}
    </div>
  )
}
