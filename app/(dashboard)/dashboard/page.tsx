import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import {
  DollarSign,
  TrendingUp,
  Activity,
  BarChart2,
  Target,
  Award,
  Wifi,
  Brain,
  BookOpen,
  Shield,
  Newspaper,
  Zap,
  Clock
} from 'lucide-react'

import { StatsCard } from '@/components/dashboard/StatsCard'
import { EquityCurve } from '@/components/dashboard/EquityCurve'
import { LiveSignals } from '@/components/dashboard/LiveSignals'
import { RecentActivity } from '@/components/dashboard/RecentActivity'

import {
  formatCurrency,
  formatPercent,
  formatUptime,
  getPnlClass,
  formatPnl
} from '@/lib/utils/format'

import { cn } from '@/lib/utils/cn'

export const metadata = {
  title: 'Dashboard'
}

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = createClient()

  const {
    data: { session }
  } = await supabase.auth.getSession()

  if (!session) {
    redirect('/login')
  }

  const userId = session.user.id
  const today = new Date().toISOString().split('T')[0]

  const [
    mt5Res,
    botRes,
    riskRes,
    openPosRes,
    tradesTodayRes,
    analyticsRes
  ] = await Promise.all([
    supabase
      .from('mt5_accounts')
      .select('*')
      .eq('user_id', userId)
      .single(),

    supabase
      .from('bot_instances')
      .select('*')
      .eq('user_id', userId)
      .single(),

    supabase
      .from('risk_profiles')
      .select('*')
      .eq('user_id', userId)
      .single(),

    supabase
      .from('open_positions')
      .select('*')
      .eq('user_id', userId),

    supabase
      .from('trades')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', `${today}T00:00:00`)
      .neq('status', 'cancelled'),

    supabase
      .from('daily_analytics')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(30),
  ])

  const mt5 = mt5Res.data as any
  const bot = botRes.data as any
  const risk = riskRes.data as any

  const openPositions = (openPosRes.data ?? []) as any[]
  const tradesToday = (tradesTodayRes.data ?? []) as any[]
  const analytics = (analyticsRes.data ?? []) as any[]

  const todayAnalytics = analytics[0] as any

  const balance = mt5?.balance ?? 0
  const equity = mt5?.equity ?? 0
  const openCount = openPositions.length
  const todayCount = tradesToday.length

  const todayPnl = todayAnalytics?.total_pnl ?? 0

  const todayPnlPct =
    balance > 0
      ? (todayPnl / balance) * 100
      : 0

  const totalPnl = analytics.reduce(
    (sum, a) => sum + (a.total_pnl ?? 0),
    0
  )

  const totalPnlPct =
    balance > 0
      ? (totalPnl / balance) * 100
      : 0

  const totalTrades = analytics.reduce(
    (sum, a) => sum + (a.total_trades ?? 0),
    0
  )

  const totalWins = analytics.reduce(
    (sum, a) => sum + (a.winning_trades ?? 0),
    0
  )

  const winRate =
    totalTrades > 0
      ? (totalWins / totalTrades) * 100
      : 0

  const isRunning = bot?.status === 'running'

  const statusItems = [
    {
      label: 'MT5 Connection',
      status: mt5?.connected
        ? 'CONNECTED'
        : 'DISCONNECTED',

      color: mt5?.connected
        ? 'text-accent-green'
        : 'text-accent-red',

      dot: mt5?.connected
        ? 'bg-accent-green'
        : 'bg-accent-red',
    },

    {
      label: 'AI Engine',
      status: isRunning
        ? 'ACTIVE'
        : 'INACTIVE',

      color: isRunning
        ? 'text-accent-green'
        : 'text-text-muted',

      dot: isRunning
        ? 'bg-accent-green'
        : 'bg-gray-500',
    },

    {
      label: 'Learning Engine',
      status: 'LEARNING',
      color: 'text-accent-blue',
      dot: 'bg-accent-blue',
    },

    {
      label: 'Risk Management',
      status: 'ACTIVE',
      color: 'text-accent-green',
      dot: 'bg-accent-green',
    },

    {
      label: 'News Filter',
      status: 'ACTIVE',
      color: 'text-accent-green',
      dot: 'bg-accent-green',
    },

    {
      label: 'Volatility Filter',
      status: 'MONITORING',
      color: 'text-accent-orange',
      dot: 'bg-accent-orange',
    },
  ]

  return (
    <div className="space-y-6 animate-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">
          Dashboard
        </h1>

        <p className="text-sm text-text-muted mt-0.5">
          Your trading overview at a glance
        </p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
        <StatsCard
          title="Balance"
          value={formatCurrency(balance)}
          subtitle={`Equity: ${formatCurrency(equity)}`}
          icon={
            <DollarSign className="w-4 h-4 text-accent-blue" />
          }
          iconBg="bg-accent-blue/15"
        />

        <StatsCard
          title="Open Trades"
          value={`${openCount}`}
          subtitle={`Max: ${risk?.max_open_trades ?? 3}`}
          icon={
            <Activity className="w-4 h-4 text-accent-orange" />
          }
          iconBg="bg-accent-orange/15"
          valueClass={
            openCount >= (risk?.max_open_trades ?? 3)
              ? 'text-accent-orange'
              : 'text-text-primary'
          }
        />

        <StatsCard
          title="Trades Today"
          value={`${todayCount}`}
          subtitle={`Max: ${risk?.max_daily_trades ?? 5}`}
          icon={
            <BarChart2 className="w-4 h-4 text-accent-purple" />
          }
          iconBg="bg-accent-purple/15"
          valueClass={
            todayCount >= (risk?.max_daily_trades ?? 5)
              ? 'text-accent-orange'
              : 'text-text-primary'
          }
        />

        <StatsCard
          title="Today's P&L"
          value={formatPnl(todayPnl)}
          subtitle={formatPercent(todayPnlPct)}
          icon={
            <TrendingUp className="w-4 h-4 text-accent-green" />
          }
          iconBg="bg-accent-green/15"
          valueClass={getPnlClass(todayPnl)}
        />

        <StatsCard
          title="Total P&L"
          value={formatPnl(totalPnl)}
          subtitle={formatPercent(totalPnlPct)}
          icon={
            <Award className="w-4 h-4 text-accent-yellow" />
          }
          iconBg="bg-accent-yellow/15"
          valueClass={getPnlClass(totalPnl)}
        />

        <StatsCard
          title="Win Rate"
          value={`${winRate.toFixed(1)}%`}
          subtitle={`${totalWins}W / ${totalTrades - totalWins}L (${totalTrades} trades)`}
          icon={
            <Target className="w-4 h-4 text-accent-green" />
          }
          iconBg="bg-accent-green/15"
          valueClass={
            winRate >= 55
              ? 'text-accent-green'
              : winRate >= 45
              ? 'text-accent-orange'
              : 'text-accent-red'
          }
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Suspense
          fallback={
            <div className="h-80 bg-card rounded-xl border border-border animate-pulse" />
          }
        >
          <EquityCurve userId={userId} />
        </Suspense>

        <Suspense
          fallback={
            <div className="h-80 bg-card rounded-xl border border-border animate-pulse" />
          }
        >
          <LiveSignals userId={userId} />
        </Suspense>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-card border border-border rounded-xl shadow-card p-5">
          <h3 className="text-sm font-semibold text-text-primary mb-4">
            Strategy Analytics
          </h3>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-background/60 rounded-lg p-3">
              <p className="text-xs text-text-muted mb-1">
                Profit Factor
              </p>

              <p className="text-xl font-bold font-num text-accent-green">
                {todayAnalytics?.profit_factor?.toFixed(2) ?? '—'}
              </p>
            </div>

            <div className="bg-background/60 rounded-lg p-3">
              <p className="text-xs text-text-muted mb-1">
                Win Rate (Today)
              </p>

              <p className="text-xl font-bold font-num text-accent-blue">
                {todayAnalytics
                  ? `${(todayAnalytics.win_rate * 100).toFixed(1)}%`
                  : '—'}
              </p>
            </div>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="h-64 bg-card rounded-xl border border-border animate-pulse" />
          }
        >
          <RecentActivity userId={userId} />
        </Suspense>
      </div>

      <div className="bg-card border border-border rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {statusItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-1.5"
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full flex-shrink-0',
                  item.dot
                )}
              />

              <span className="text-xs text-text-muted">
                {item.label}:
              </span>

              <span
                className={cn(
                  'text-xs font-semibold',
                  item.color
                )}
              >
                {item.status}
              </span>
            </div>
          ))}

          <div className="flex items-center gap-1.5 ml-auto">
            <Clock className="w-3 h-3 text-text-muted" />

            <span className="text-xs text-text-muted">
              Uptime:
            </span>

            <span className="text-xs font-semibold text-text-secondary font-num">
              {formatUptime(bot?.started_at ?? null)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}