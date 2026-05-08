'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate } from '@/lib/utils/format'
import { cn } from '@/lib/utils/cn'
import { Loader2, TrendingUp } from 'lucide-react'
import type { EquitySnapshot } from '@/lib/types/database'
import { subDays, subMonths } from 'date-fns'

type Range = '1D' | '7D' | '30D' | 'ALL'

interface ChartPoint {
  time: string
  equity: number
  balance: number
}

interface EquityCurveProps {
  userId: string
}

interface TooltipPayload {
  value: number
  name: string
  color: string
}

function CustomTooltip({ active, payload, label }: {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2.5 shadow-card text-xs">
      <p className="text-text-muted mb-1.5">{label}</p>
      {payload.map((p: TooltipPayload, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-text-secondary capitalize">{p.name}:</span>
          <span className="font-semibold text-text-primary font-num">{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function EquityCurve({ userId }: EquityCurveProps) {
  const [range, setRange] = useState<Range>('7D')
  const [data, setData] = useState<ChartPoint[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchData = useCallback(async () => {
    setLoading(true)

    let since: Date | null = null
    const now = new Date()
    if (range === '1D') since = subDays(now, 1)
    else if (range === '7D') since = subDays(now, 7)
    else if (range === '30D') since = subMonths(now, 1)

    let query = supabase
      .from('equity_snapshots')
      .select('*')
      .eq('user_id', userId)
      .order('timestamp', { ascending: true })

    if (since) {
      query = query.gte('timestamp', since.toISOString())
    }

    const { data: rows } = await query.limit(500)

    if (rows) {
      // Downsample if too many points
      const MAX_POINTS = 100
      let sampled: EquitySnapshot[] = rows
      if (rows.length > MAX_POINTS) {
        const step = Math.ceil(rows.length / MAX_POINTS)
        sampled = rows.filter((_, i) => i % step === 0)
        // Always include last
        if (sampled[sampled.length - 1] !== rows[rows.length - 1]) {
          sampled.push(rows[rows.length - 1])
        }
      }

      setData(
        sampled.map((r) => ({
          time: formatDate(r.timestamp, range === '1D' ? 'HH:mm' : 'dd MMM'),
          equity: r.equity,
          balance: r.balance,
        }))
      )
    } else {
      // No data — generate a flat placeholder so chart renders
      setData([])
    }

    setLoading(false)
  }, [userId, range, supabase])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const ranges: Range[] = ['1D', '7D', '30D', 'ALL']

  // Calculate summary
  const first = data[0]?.equity ?? 0
  const last = data[data.length - 1]?.equity ?? 0
  const change = last - first
  const changePct = first > 0 ? ((change / first) * 100) : 0
  const isPositive = change >= 0

  return (
    <div className="bg-card border border-border rounded-xl shadow-card">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-accent-green/15 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-accent-green" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Performance Overview</h3>
            <p className="text-xs text-text-muted">Equity curve</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {ranges.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                'px-2.5 py-1 text-xs font-medium rounded transition-all duration-150',
                range === r
                  ? 'bg-accent-blue text-white'
                  : 'text-text-muted hover:text-text-secondary hover:bg-white/5'
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Summary bar */}
      {data.length > 0 && (
        <div className="px-5 py-3 flex items-center gap-4 border-b border-border/50">
          <div>
            <p className="text-xs text-text-muted">Current Equity</p>
            <p className="text-lg font-bold font-num text-text-primary">{formatCurrency(last)}</p>
          </div>
          <div
            className={cn(
              'flex items-center gap-1 text-sm font-medium px-2 py-0.5 rounded',
              isPositive ? 'bg-accent-green/10 text-accent-green' : 'bg-accent-red/10 text-accent-red'
            )}
          >
            <span>{isPositive ? '+' : ''}{formatCurrency(change)}</span>
            <span className="text-xs opacity-80">({isPositive ? '+' : ''}{changePct.toFixed(2)}%)</span>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="p-5 h-64">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-text-muted" />
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-text-muted">
            <TrendingUp className="w-10 h-10 mb-2 opacity-30" />
            <p className="text-sm">No equity data for this period</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fill: '#6b7280', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: '#6b7280', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `R${(v / 1000).toFixed(0)}k`}
                width={48}
              />
              <Tooltip content={<CustomTooltip />} />
              {first > 0 && (
                <ReferenceLine y={first} stroke="#374151" strokeDasharray="3 3" />
              )}
              <Area
                type="monotone"
                dataKey="equity"
                name="Equity"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#equityGradient)"
                dot={false}
                activeDot={{ r: 4, fill: '#10b981', stroke: '#0d1117', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
