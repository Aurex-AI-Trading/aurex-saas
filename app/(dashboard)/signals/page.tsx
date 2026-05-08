'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Zap, ArrowUpRight, ArrowDownRight, Filter, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  formatDateTime, getTierBadgeClass, getSignalStatusClass, getScoreClass, formatPrice
} from '@/lib/utils/format'
import { cn } from '@/lib/utils/cn'
import type { Signal } from '@/lib/types/database'

const SYMBOLS = ['All', 'EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'NZDUSD', 'USDCAD', 'XAUUSD']
const STATUSES = ['All', 'pending', 'executed', 'blocked', 'expired', 'cancelled']

export default function SignalsPage() {
  const supabase = createClient()
  const [signals, setSignals] = useState<Signal[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const limit = 20

  const [symbolFilter, setSymbolFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [expanded, setExpanded] = useState<string | null>(null)

  const fetchSignals = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    let query = supabase
      .from('signals')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (symbolFilter !== 'All') query = query.eq('symbol', symbolFilter)
    if (statusFilter !== 'All') query = query.eq('status', statusFilter)

    const from = (page - 1) * limit
    query = query.range(from, from + limit - 1)

    const { data, count } = await query
    setSignals(data ?? [])
    setTotal(count ?? 0)
    setLoading(false)
  }, [supabase, symbolFilter, statusFilter, page])

  useEffect(() => {
    fetchSignals()
  }, [fetchSignals])

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-6 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Signals</h1>
          <p className="text-sm text-text-muted mt-0.5">{total} signals total</p>
        </div>
        <button onClick={fetchSignals} className="p-2 rounded-lg hover:bg-white/5 text-text-muted hover:text-text-secondary transition-all">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-xl p-4 flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-text-muted" />
          <span className="text-xs font-medium text-text-muted">Filter:</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SYMBOLS.map((sym) => (
            <button
              key={sym}
              onClick={() => { setSymbolFilter(sym); setPage(1) }}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-medium transition-all',
                symbolFilter === sym
                  ? 'bg-accent-blue text-white'
                  : 'bg-border/60 text-text-secondary hover:text-text-primary hover:bg-border'
              )}
            >
              {sym}
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-border" />

        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1) }}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-medium transition-all capitalize',
                statusFilter === s
                  ? 'bg-accent-blue text-white'
                  : 'bg-border/60 text-text-secondary hover:text-text-primary hover:bg-border'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Signals table */}
      <div className="bg-card border border-border rounded-xl shadow-card">
        {loading ? (
          <div className="flex items-center justify-center h-40 text-text-muted text-sm">Loading signals…</div>
        ) : signals.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-text-muted">
            <Zap className="w-10 h-10 opacity-20 mb-2" />
            <p className="text-sm">No signals found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    {['Symbol', 'Direction', 'Score', 'Conf.', 'Entry', 'SL', 'TP', 'R:R', 'Tier', 'Status', 'Time'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {signals.map((signal) => (
                    <>
                      <tr
                        key={signal.id}
                        className="hover:bg-white/[0.02] transition-colors cursor-pointer"
                        onClick={() => setExpanded(expanded === signal.id ? null : signal.id)}
                      >
                        <td className="px-4 py-3 font-semibold text-text-primary">{signal.symbol}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {signal.direction === 'BUY' ? (
                              <ArrowUpRight className="w-3.5 h-3.5 text-accent-green" />
                            ) : (
                              <ArrowDownRight className="w-3.5 h-3.5 text-accent-red" />
                            )}
                            <span className={cn('text-xs font-semibold', signal.direction === 'BUY' ? 'text-accent-green' : 'text-accent-red')}>
                              {signal.direction}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn('text-sm font-bold font-num', getScoreClass(signal.score ?? 0))}>
                            {signal.score?.toFixed(0) ?? '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs font-num text-text-secondary">{signal.confidence?.toFixed(0) ?? '—'}%</td>
                        <td className="px-4 py-3 font-num text-xs text-text-secondary">{signal.entry_price ? formatPrice(signal.entry_price) : '—'}</td>
                        <td className="px-4 py-3 font-num text-xs text-accent-red">{signal.sl ? formatPrice(signal.sl) : '—'}</td>
                        <td className="px-4 py-3 font-num text-xs text-accent-green">{signal.tp ? formatPrice(signal.tp) : '—'}</td>
                        <td className="px-4 py-3 text-xs text-text-secondary">{signal.rr_ratio ? `${signal.rr_ratio.toFixed(1)}R` : '—'}</td>
                        <td className="px-4 py-3">
                          {signal.tier ? (
                            <span className={cn('badge text-[10px]', getTierBadgeClass(signal.tier))}>{signal.tier}</span>
                          ) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn('badge text-[10px] uppercase font-bold', getSignalStatusClass(signal.status))}>
                            {signal.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-text-muted">{formatDateTime(signal.created_at)}</td>
                      </tr>

                      {/* Expanded row */}
                      {expanded === signal.id && (
                        <tr key={`${signal.id}-expanded`} className="bg-background/40">
                          <td colSpan={11} className="px-6 py-4">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                              <div>
                                <p className="text-text-muted mb-1">Strategy</p>
                                <p className="text-text-secondary">{signal.strategy ?? '—'}</p>
                              </div>
                              <div>
                                <p className="text-text-muted mb-1">Timeframe</p>
                                <p className="text-text-secondary">{signal.timeframe ?? '—'}</p>
                              </div>
                              <div>
                                <p className="text-text-muted mb-1">Rejection Reason</p>
                                <p className={cn(signal.rejection_reason ? 'text-accent-red' : 'text-text-secondary')}>
                                  {signal.rejection_reason ?? '—'}
                                </p>
                              </div>
                              <div>
                                <p className="text-text-muted mb-1">Trade ID</p>
                                <p className="text-text-secondary font-mono">{signal.trade_id?.slice(0, 8) ?? '—'}</p>
                              </div>
                              {signal.indicators && Object.keys(signal.indicators).length > 0 && (
                                <div className="col-span-full">
                                  <p className="text-text-muted mb-1">Indicators</p>
                                  <p className="text-text-secondary font-mono text-[10px] break-all">
                                    {JSON.stringify(signal.indicators)}
                                  </p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-border">
                <p className="text-xs text-text-muted">
                  Page {page} of {totalPages} ({total} total)
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 rounded-md hover:bg-white/5 disabled:opacity-40 text-text-muted"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="p-1.5 rounded-md hover:bg-white/5 disabled:opacity-40 text-text-muted"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
