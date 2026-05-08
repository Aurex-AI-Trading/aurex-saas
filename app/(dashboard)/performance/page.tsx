'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { BarChart2, TrendingUp, Award, Target } from 'lucide-react'
import { formatCurrency, formatPnl, getPnlClass, formatDate, formatPercent } from '@/lib/utils/format'
import { cn } from '@/lib/utils/cn'
import type { DailyAnalytics, Trade } from '@/lib/types/database'

const PIE_COLORS = ['#10b981', '#3b82f6', '#f97316', '#ef4444', '#8b5cf6', '#eab308']

interface SymbolStats {
  symbol: string
  wins: number
  losses: number
  pnl: number
  win_rate: number
  count: number
}

export default function PerformancePage() {
  const supabase = createClient()
  const [analytics, setAnalytics] = useState<DailyAnalytics[]>([])
  const [trades, setTrades] = useState<Trade[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [analyticsRes, tradesRes] = await Promise.all([
        supabase
          .from('daily_analytics')
          .select('*')
          .eq('user_id', user.id)
          .order('date', { ascending: false })
          .limit(90),
        supabase
          .from('trades')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'closed')
          .order('closed_at', { ascending: false })
          .limit(500),
      ])

      setAnalytics(analyticsRes.data ?? [])
      setTrades(tradesRes.data ?? [])
      setLoading(false)
    }
    load()
  }, [supabase])

  // Compute stats
  const totalTrades = trades.length
  const wins = trades.filter((t) => t.pnl_zar > 0)
  const losses = trades.filter((t) => t.pnl_zar < 0)
  const winRate = totalTrades > 0 ? (wins.length / totalTrades) * 100 : 0
  const grossProfit = wins.reduce((s, t) => s + t.pnl_zar, 0)
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl_zar, 0))
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 999 : 0
  const avgWin = wins.length > 0 ? grossProfit / wins.length : 0
  const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0
  const expectancy = totalTrades > 0
    ? (winRate / 100) * avgWin - (1 - winRate / 100) * avgLoss
    : 0
  const totalPnl = trades.reduce((s, t) => s + t.pnl_zar, 0)
  const maxDrawdown = analytics.length > 0
    ? Math.max(...analytics.map((a) => a.max_drawdown_pct)) * 100
    : 0

  // By symbol breakdown
  const symbolMap: Record<string, SymbolStats> = {}
  trades.forEach((t) => {
    if (!symbolMap[t.symbol]) {
      symbolMap[t.symbol] = { symbol: t.symbol, wins: 0, losses: 0, pnl: 0, win_rate: 0, count: 0 }
    }
    symbolMap[t.symbol].count++
    symbolMap[t.symbol].pnl += t.pnl_zar
    if (t.pnl_zar > 0) symbolMap[t.symbol].wins++
    else symbolMap[t.symbol].losses++
  })
  const symbolStats = Object.values(symbolMap).map((s) => ({
    ...s,
    win_rate: s.count > 0 ? (s.wins / s.count) * 100 : 0,
  })).sort((a, b) => b.count - a.count)

  // Daily P&L chart data (last 30 days)
  const chartData = [...analytics].reverse().slice(-30).map((a) => ({
    date: formatDate(a.date, 'dd MMM'),
    pnl: a.total_pnl,
    win_rate: parseFloat((a.win_rate * 100).toFixed(1)),
  }))

  // Pie chart data
  const pieData = symbolStats.slice(0, 6).map((s) => ({
    name: s.symbol,
    value: s.count,
  }))

  const keyMetrics = [
    { label: 'Total P&L', value: formatPnl(totalPnl), cls: getPnlClass(totalPnl) },
    { label: 'Win Rate', value: `${winRate.toFixed(1)}%`, cls: winRate >= 55 ? 'text-accent-green' : winRate >= 45 ? 'text-accent-orange' : 'text-accent-red' },
    { label: 'Profit Factor', value: profitFactor.toFixed(2), cls: profitFactor >= 1.5 ? 'text-accent-green' : profitFactor >= 1 ? 'text-accent-orange' : 'text-accent-red' },
    { label: 'Expectancy', value: formatCurrency(expectancy), cls: getPnlClass(expectancy) },
    { label: 'Avg Winner', value: formatCurrency(avgWin), cls: 'text-accent-green' },
    { label: 'Avg Loser', value: `-${formatCurrency(avgLoss)}`, cls: 'text-accent-red' },
    { label: 'Max Drawdown', value: `${maxDrawdown.toFixed(2)}%`, cls: maxDrawdown < 5 ? 'text-accent-green' : maxDrawdown < 10 ? 'text-accent-orange' : 'text-accent-red' },
    { label: 'Total Trades', value: `${totalTrades}`, cls: 'text-text-primary' },
  ]

  return (
    <div className="space-y-6 animate-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Performance</h1>
        <p className="text-sm text-text-muted mt-0.5">Detailed trading statistics and analysis</p>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {keyMetrics.map((m) => (
          <div key={m.label} className="bg-card border border-border rounded-xl p-4 shadow-card">
            <p className="text-[10px] font-medium text-text-muted uppercase tracking-wider mb-1">{m.label}</p>
            <p className={cn('text-xl font-bold font-num', m.cls)}>{loading ? '—' : m.value}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* P&L by day bar chart */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-card">
          <div className="flex items-center gap-2.5 mb-4">
            <BarChart2 className="w-4 h-4 text-accent-blue" />
            <h3 className="text-sm font-semibold text-text-primary">Daily P&L (Last 30 Days)</h3>
          </div>
          <div className="h-52">
            {loading || chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-text-muted text-sm">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v) => `R${v >= 0 ? '' : '-'}${Math.abs(v / 1000).toFixed(0)}k`} width={44} />
                  <Tooltip
                    formatter={(val: number) => [formatCurrency(val), 'P&L']}
                    contentStyle={{ background: '#161b27', border: '1px solid #1f2937', borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: '#9ca3af' }}
                  />
                  <Bar dataKey="pnl" radius={[3, 3, 0, 0]}>
                    {chartData.map((d, i) => (
                      <Cell key={i} fill={d.pnl >= 0 ? '#10b981' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Symbol pie chart */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-card">
          <div className="flex items-center gap-2.5 mb-4">
            <Target className="w-4 h-4 text-accent-purple" />
            <h3 className="text-sm font-semibold text-text-primary">Trade Distribution by Symbol</h3>
          </div>
          <div className="h-52">
            {loading || pieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-text-muted text-sm">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend
                    formatter={(value) => <span style={{ color: '#9ca3af', fontSize: 11 }}>{value}</span>}
                    iconSize={8}
                  />
                  <Tooltip
                    formatter={(val: number) => [`${val} trades`]}
                    contentStyle={{ background: '#161b27', border: '1px solid #1f2937', borderRadius: 8, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Symbol breakdown table */}
      <div className="bg-card border border-border rounded-xl shadow-card">
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border">
          <Award className="w-4 h-4 text-accent-yellow" />
          <h3 className="text-sm font-semibold text-text-primary">Performance by Symbol</h3>
        </div>
        {loading ? (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">Loading…</div>
        ) : symbolStats.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">No closed trades</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  {['Symbol', 'Trades', 'Wins', 'Losses', 'Win Rate', 'Total P&L', 'Avg P&L'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {symbolStats.map((s) => (
                  <tr key={s.symbol} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 font-semibold text-text-primary">{s.symbol}</td>
                    <td className="px-4 py-3 text-text-secondary">{s.count}</td>
                    <td className="px-4 py-3 text-accent-green">{s.wins}</td>
                    <td className="px-4 py-3 text-accent-red">{s.losses}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-border rounded-full overflow-hidden">
                          <div
                            className={cn('h-full rounded-full', s.win_rate >= 55 ? 'bg-accent-green' : s.win_rate >= 45 ? 'bg-accent-orange' : 'bg-accent-red')}
                            style={{ width: `${s.win_rate}%` }}
                          />
                        </div>
                        <span className="text-xs font-num">{s.win_rate.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className={cn('px-4 py-3 font-num font-semibold', getPnlClass(s.pnl))}>
                      {formatPnl(s.pnl)}
                    </td>
                    <td className={cn('px-4 py-3 font-num', getPnlClass(s.pnl / s.count))}>
                      {formatPnl(s.pnl / s.count)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Trade log */}
      <div className="bg-card border border-border rounded-xl shadow-card">
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border">
          <TrendingUp className="w-4 h-4 text-accent-green" />
          <h3 className="text-sm font-semibold text-text-primary">Recent Closed Trades</h3>
        </div>
        {loading ? (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">Loading…</div>
        ) : trades.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">No closed trades</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  {['Symbol', 'Dir', 'Lots', 'Entry', 'Exit', 'P&L', 'Pips', 'R:R', 'Score', 'Tier', 'Closed'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {trades.slice(0, 50).map((trade) => (
                  <tr key={trade.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 font-semibold text-text-primary">{trade.symbol}</td>
                    <td className="px-4 py-3">
                      <span className={cn('text-xs font-bold', trade.direction === 'BUY' ? 'text-accent-green' : 'text-accent-red')}>
                        {trade.direction}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-num text-xs text-text-secondary">{trade.lot_size?.toFixed(2) ?? '—'}</td>
                    <td className="px-4 py-3 font-num text-xs text-text-secondary">{trade.entry_price?.toFixed(5) ?? '—'}</td>
                    <td className="px-4 py-3 font-num text-xs text-text-secondary">{trade.exit_price?.toFixed(5) ?? '—'}</td>
                    <td className={cn('px-4 py-3 font-num font-semibold', getPnlClass(trade.pnl_zar))}>
                      {formatPnl(trade.pnl_zar)}
                    </td>
                    <td className={cn('px-4 py-3 font-num text-xs', getPnlClass(trade.pnl_pips))}>
                      {trade.pnl_pips?.toFixed(1) ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">{trade.rr_ratio ? `${trade.rr_ratio.toFixed(1)}R` : '—'}</td>
                    <td className="px-4 py-3 text-xs font-num text-text-secondary">{trade.score?.toFixed(0) ?? '—'}</td>
                    <td className="px-4 py-3">
                      {trade.tier ? (
                        <span className={cn('badge text-[10px]', trade.tier === 'T1' ? 'bg-accent-green/15 text-accent-green border border-accent-green/30' : trade.tier === 'T2' ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30' : 'bg-accent-orange/15 text-accent-orange border border-accent-orange/30')}>
                          {trade.tier}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">{trade.closed_at ? formatDate(trade.closed_at, 'dd MMM HH:mm') : '—'}</td>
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
