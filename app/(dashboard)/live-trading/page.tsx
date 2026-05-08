'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRealtimePositions, useRealtimeBotStatus, useRealtimeTrades } from '@/lib/hooks/useRealtime'
import {
  Radio, Play, Square, ArrowUpRight, ArrowDownRight,
  Loader2, AlertTriangle, Wifi, WifiOff, RefreshCw
} from 'lucide-react'
import {
  formatCurrency, formatPnl, formatDate, getPnlClass,
  formatLots, formatPrice, formatUptime, getBotStatusClass
} from '@/lib/utils/format'
import { cn } from '@/lib/utils/cn'
import toast from 'react-hot-toast'

export default function LiveTradingPage() {
  const supabase = createClient()
  const [userId, setUserId] = useState<string | null>(null)
  const [mt5Account, setMt5Account] = useState<Record<string, unknown> | null>(null)
  const [starting, setStarting] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [confirmStop, setConfirmStop] = useState(false)

  const { positions, loading: posLoading, refetch: refetchPos } = useRealtimePositions(userId)
  const { botInstance, loading: botLoading } = useRealtimeBotStatus(userId)
  const { trades: allTrades, refetch: refetchTrades } = useRealtimeTrades(userId)

  const todayPrefix = new Date().toISOString().split('T')[0]
  const todayTrades = allTrades.filter(
    (t) => t.created_at && (t.created_at as string).startsWith(todayPrefix)
  )

  const isRunning = botInstance?.status === 'running'
  const isBusy = starting || stopping

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)
      const mt5Res = await supabase.from('mt5_accounts').select('*').eq('user_id', user.id).single()
      setMt5Account(mt5Res.data)
    }
    init()
  }, [supabase])

  const handleStartBot = useCallback(async () => {
    setStarting(true)
    try {
      const res = await fetch('/api/bot/start', { method: 'POST' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Bot started successfully!')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to start bot')
    } finally {
      setStarting(false)
    }
  }, [])

  const handleStopBot = useCallback(async () => {
    setStopping(true)
    setConfirmStop(false)
    try {
      const res = await fetch('/api/bot/stop', { method: 'POST' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Bot stopped')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to stop bot')
    } finally {
      setStopping(false)
    }
  }, [])

  const totalUnrealizedPnl = positions.reduce((sum, p) => sum + (p.unrealized_pnl ?? 0), 0)
  const todayPnl = todayTrades
    .filter((t) => t.status === 'closed')
    .reduce((sum, t) => sum + ((t.pnl_zar as number) ?? 0), 0)

  return (
    <div className="space-y-6 animate-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Live Trading</h1>
        <p className="text-sm text-text-muted mt-0.5">Control your bot and monitor live positions</p>
      </div>

      {/* Top row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Bot control panel */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-card">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 bg-accent-blue/15 rounded-lg flex items-center justify-center">
              <Radio className="w-4.5 h-4.5 text-accent-blue" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Bot Control Panel</h2>
              <p className="text-xs text-text-muted">Start or stop automated trading</p>
            </div>
          </div>

          {/* Status indicator */}
          <div className={cn(
            'flex items-center gap-3 p-4 rounded-xl mb-5 border',
            isRunning
              ? 'bg-accent-green/10 border-accent-green/30'
              : botInstance?.status === 'error'
              ? 'bg-accent-red/10 border-accent-red/30'
              : 'bg-border/50 border-border'
          )}>
            <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', isRunning ? 'bg-accent-green/20' : 'bg-border')}>
              <Radio className={cn('w-5 h-5', getBotStatusClass(botInstance?.status ?? 'stopped'))} />
            </div>
            <div className="flex-1">
              <p className={cn('text-sm font-semibold', getBotStatusClass(botInstance?.status ?? 'stopped'))}>
                {botLoading ? 'Loading…' : (botInstance?.status ?? 'stopped').toUpperCase()}
              </p>
              {isRunning && botInstance?.started_at && (
                <p className="text-xs text-text-muted">Uptime: {formatUptime(botInstance.started_at as string)}</p>
              )}
              {botInstance?.error_message && (
                <p className="text-xs text-accent-red">{botInstance.error_message}</p>
              )}
            </div>
            {isRunning && (
              <span className="flex items-center gap-1 text-xs text-accent-green font-medium">
                <span className="w-1.5 h-1.5 bg-accent-green rounded-full animate-pulse" />
                LIVE
              </span>
            )}
          </div>

          {/* Action buttons */}
          {!isRunning ? (
            <button
              onClick={handleStartBot}
              disabled={isBusy || botLoading || !mt5Account}
              className="w-full flex items-center justify-center gap-2 bg-accent-green hover:bg-accent-green-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all"
            >
              {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {starting ? 'Starting Bot…' : 'Start Bot'}
            </button>
          ) : confirmStop ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-accent-orange bg-accent-orange/10 border border-accent-orange/30 rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>This will stop the bot. Open positions remain open.</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleStopBot}
                  disabled={isBusy}
                  className="flex-1 flex items-center justify-center gap-2 bg-accent-red hover:bg-accent-red-dark disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl transition-all text-sm"
                >
                  {stopping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4" />}
                  Confirm Stop
                </button>
                <button
                  onClick={() => setConfirmStop(false)}
                  className="flex-1 bg-border hover:bg-border-subtle text-text-primary font-semibold py-2.5 rounded-xl transition-all text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setConfirmStop(true)}
              disabled={isBusy}
              className="w-full flex items-center justify-center gap-2 bg-accent-red/10 hover:bg-accent-red/20 border border-accent-red/30 text-accent-red font-semibold py-3 rounded-xl transition-all"
            >
              <Square className="w-4 h-4" />
              Stop Bot
            </button>
          )}

          {!mt5Account && (
            <p className="text-xs text-accent-orange text-center mt-3">
              Configure your MT5 account in Settings first
            </p>
          )}
        </div>

        {/* MT5 status panel */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-accent-green/15 rounded-lg flex items-center justify-center">
                {(mt5Account?.connected as boolean) ? (
                  <Wifi className="w-4.5 h-4.5 text-accent-green" />
                ) : (
                  <WifiOff className="w-4.5 h-4.5 text-text-muted" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-semibold text-text-primary">MT5 Account</h2>
                <p className="text-xs text-text-muted">
                  {(mt5Account?.connected as boolean) ? 'Connected' : 'Not connected'}
                </p>
              </div>
            </div>
          </div>

          {mt5Account ? (
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Account', value: String(mt5Account.account_number ?? '—') },
                { label: 'Broker', value: String(mt5Account.broker_server ?? '—') },
                { label: 'Balance', value: formatCurrency(Number(mt5Account.balance ?? 0)) },
                { label: 'Equity', value: formatCurrency(Number(mt5Account.equity ?? 0)) },
                { label: 'Free Margin', value: formatCurrency(Number(mt5Account.free_margin ?? 0)) },
                { label: 'Leverage', value: `1:${mt5Account.leverage ?? 100}` },
              ].map(({ label, value }) => (
                <div key={label} className="bg-background/60 rounded-lg p-3">
                  <p className="text-[10px] text-text-muted mb-0.5">{label}</p>
                  <p className="text-sm font-semibold text-text-primary font-num">{value}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-text-muted">
              <WifiOff className="w-10 h-10 opacity-20 mx-auto mb-2" />
              <p className="text-sm">No MT5 account configured</p>
              <a href="/dashboard/settings" className="text-xs text-accent-blue hover:underline mt-1 block">
                Set up in Settings →
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Open Positions */}
      <div className="bg-card border border-border rounded-xl shadow-card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              Open Positions ({positions.length})
            </h2>
            <p className={cn('text-xs mt-0.5', getPnlClass(totalUnrealizedPnl))}>
              Unrealized P&L: {formatPnl(totalUnrealizedPnl)}
            </p>
          </div>
          <button onClick={refetchPos} className="p-1.5 rounded-md hover:bg-white/5 text-text-muted hover:text-text-secondary transition-all">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {posLoading ? (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">Loading positions…</div>
        ) : positions.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">No open positions</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  {['Symbol', 'Direction', 'Lots', 'Entry', 'Current', 'SL', 'TP', 'Unrealized P&L', 'Ticket', 'Opened'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {positions.map((pos) => (
                  <tr key={pos.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 font-semibold text-text-primary">{pos.symbol}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {pos.direction === 'BUY' ? (
                          <ArrowUpRight className="w-3.5 h-3.5 text-accent-green" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5 text-accent-red" />
                        )}
                        <span className={cn('text-xs font-semibold', pos.direction === 'BUY' ? 'text-accent-green' : 'text-accent-red')}>
                          {pos.direction}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-num text-text-secondary">{formatLots(Number(pos.lot_size ?? 0))}</td>
                    <td className="px-4 py-3 font-num text-text-secondary">{formatPrice(Number(pos.entry_price ?? 0))}</td>
                    <td className="px-4 py-3 font-num text-text-primary">{formatPrice(Number(pos.current_price ?? 0))}</td>
                    <td className="px-4 py-3 font-num text-accent-red">{pos.sl ? formatPrice(Number(pos.sl)) : '—'}</td>
                    <td className="px-4 py-3 font-num text-accent-green">{pos.tp ? formatPrice(Number(pos.tp)) : '—'}</td>
                    <td className={cn('px-4 py-3 font-num font-semibold', getPnlClass(Number(pos.unrealized_pnl ?? 0)))}>
                      {formatPnl(Number(pos.unrealized_pnl ?? 0))}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-text-muted">{pos.mt5_ticket ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {pos.opened_at ? formatDate(pos.opened_at as string, 'dd MMM HH:mm') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Today's Trades */}
      <div className="bg-card border border-border rounded-xl shadow-card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Today&apos;s Trades ({todayTrades.length})</h2>
            <p className={cn('text-xs mt-0.5', getPnlClass(todayPnl))}>
              Realized P&L: {formatPnl(todayPnl)}
            </p>
          </div>
          <button onClick={refetchTrades} className="p-1.5 rounded-md hover:bg-white/5 text-text-muted hover:text-text-secondary transition-all">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        {todayTrades.length === 0 ? (
          <div className="flex items-center justify-center h-20 text-text-muted text-sm">No trades today</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  {['Symbol', 'Dir', 'Lots', 'Entry', 'Exit', 'P&L', 'Score', 'Tier', 'Status', 'Time'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {todayTrades.map((trade) => (
                  <tr key={trade.id as string} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 font-semibold text-text-primary">{trade.symbol as string}</td>
                    <td className="px-4 py-3">
                      <span className={cn('text-xs font-bold', trade.direction === 'BUY' ? 'text-accent-green' : 'text-accent-red')}>
                        {trade.direction as string}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-num text-text-secondary">{formatLots(Number(trade.lot_size ?? 0))}</td>
                    <td className="px-4 py-3 font-num text-xs text-text-secondary">{trade.entry_price ? formatPrice(Number(trade.entry_price)) : '—'}</td>
                    <td className="px-4 py-3 font-num text-xs text-text-secondary">{trade.exit_price ? formatPrice(Number(trade.exit_price)) : '—'}</td>
                    <td className={cn('px-4 py-3 font-num font-semibold', getPnlClass(Number(trade.pnl_zar ?? 0)))}>
                      {formatPnl(Number(trade.pnl_zar ?? 0))}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">{trade.score ? `${Number(trade.score).toFixed(0)}` : '—'}</td>
                    <td className="px-4 py-3 text-xs text-text-muted">{(trade.tier as string) ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn('badge text-[10px]', trade.status === 'open' ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30' : 'bg-border/60 text-text-muted border border-border')}>
                        {(trade.status as string).toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">{trade.created_at ? formatDate(trade.created_at as string, 'HH:mm:ss') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
