import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatCurrency, formatDate, formatRelativeTime, getBotStatusClass, formatUptime } from '@/lib/utils/format'
import { cn } from '@/lib/utils/cn'
import { Users, Activity, BarChart2, DollarSign, Wifi, WifiOff, Play, Square } from 'lucide-react'

export const metadata = { title: 'Admin Dashboard' }
export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const supabase = createClient()

  const { data: { session } } = await supabase.auth.getSession()

  if (!session) redirect('/login')

  const { data: adminCheck } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .single()

  if ((adminCheck as any)?.role !== 'admin') {
    redirect('/dashboard')
  }

  const today = new Date().toISOString().split('T')[0]

  const [usersRes, botsRes, tradesTodayRes] = await Promise.all([
    supabase
      .from('profiles')
      .select(`
        *,
        subscriptions (plan, status),
        bot_instances (status, last_heartbeat, uptime_seconds, started_at),
        mt5_accounts (account_number, broker_server, connected, balance, equity)
      `)
      .order('created_at', { ascending: false })
      .limit(50),

    supabase
      .from('bot_instances')
      .select('*')
      .eq('status', 'running'),

    supabase
      .from('trades')
      .select('pnl_zar, user_id, symbol, direction, status')
      .gte('created_at', `${today}T00:00:00`)
  ])

  const users = (usersRes.data ?? []) as any[]
  const runningBots = (botsRes.data ?? []) as any[]
  const tradesToday = (tradesTodayRes.data ?? []) as any[]

  const totalTradesToday = tradesToday.length

  const platformPnl = tradesToday.reduce(
    (sum, t) => sum + (t.pnl_zar ?? 0),
    0
  )

  const totalUsers = users.length
  const activeBotsCount = runningBots.length

  const statusColor = {
    active: 'text-accent-green',
    suspended: 'text-accent-red',
    pending: 'text-accent-orange',
  }

  const planColor = {
    free: 'text-text-muted',
    starter: 'text-accent-blue',
    pro: 'text-accent-green',
    enterprise: 'text-accent-purple',
  }

  return (
    <div className="space-y-6 animate-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">
          Admin Dashboard
        </h1>

        <p className="text-sm text-text-muted mt-0.5">
          Platform overview and user management
        </p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            title: 'Total Users',
            value: totalUsers,
            icon: Users,
            color: 'bg-accent-blue/15',
            iconColor: 'text-accent-blue'
          },
          {
            title: 'Active Bots',
            value: activeBotsCount,
            icon: Activity,
            color: 'bg-accent-green/15',
            iconColor: 'text-accent-green'
          },
          {
            title: 'Trades Today',
            value: totalTradesToday,
            icon: BarChart2,
            color: 'bg-accent-purple/15',
            iconColor: 'text-accent-purple'
          },
          {
            title: 'Platform P&L',
            value: formatCurrency(platformPnl),
            icon: DollarSign,
            color: platformPnl >= 0
              ? 'bg-accent-green/15'
              : 'bg-accent-red/15',
            iconColor: platformPnl >= 0
              ? 'text-accent-green'
              : 'text-accent-red'
          }
        ].map((stat) => (
          <div
            key={stat.title}
            className="bg-card border border-border rounded-xl p-5 shadow-card"
          >
            <div className="flex items-start justify-between mb-3">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                {stat.title}
              </p>

              <div
                className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center',
                  stat.color
                )}
              >
                <stat.icon
                  className={cn('w-4 h-4', stat.iconColor)}
                />
              </div>
            </div>

            <p className="text-2xl font-bold font-num text-text-primary">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl shadow-card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-text-primary">
            Users ({totalUsers})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50">
                {[
                  'User',
                  'Plan',
                  'Status',
                  'Bot',
                  'MT5',
                  'Balance',
                  'Joined',
                  'Actions'
                ].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-border/30">
              {users.map((user) => {
                const sub = user.subscriptions?.[0]
                const bot = user.bot_instances?.[0]
                const mt5 = user.mt5_accounts?.[0]

                return (
                  <tr
                    key={user.id}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-text-primary">
                          {user.full_name ?? '—'}
                        </p>

                        <p className="text-xs text-text-muted">
                          {user.email}
                        </p>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'text-xs font-semibold uppercase',
                          planColor[
                            sub?.plan as keyof typeof planColor
                          ] ?? 'text-text-muted'
                        )}
                      >
                        {sub?.plan ?? 'free'}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'text-xs font-medium capitalize',
                          statusColor[
                            user.status as keyof typeof statusColor
                          ] ?? 'text-text-muted'
                        )}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {bot?.status === 'running' ? (
                          <Play className="w-3 h-3 text-accent-green" />
                        ) : (
                          <Square className="w-3 h-3 text-text-muted" />
                        )}

                        <span
                          className={cn(
                            'text-xs',
                            getBotStatusClass(bot?.status ?? 'stopped')
                          )}
                        >
                          {bot?.status ?? 'stopped'}
                        </span>
                      </div>

                      {bot?.status === 'running' && bot.started_at && (
                        <p className="text-[10px] text-text-muted">
                          {formatUptime(bot.started_at)}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {mt5?.connected ? (
                          <Wifi className="w-3 h-3 text-accent-green" />
                        ) : (
                          <WifiOff className="w-3 h-3 text-text-muted" />
                        )}

                        <span className="text-xs text-text-secondary font-mono">
                          {mt5?.account_number ?? '—'}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span className="text-xs font-num text-text-primary">
                        {mt5
                          ? formatCurrency(mt5.balance)
                          : '—'}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">
                        {formatDate(user.created_at, 'dd MMM yy')}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className={
                            user.status === 'active'
                              ? 'text-xs text-accent-red hover:underline'
                              : 'text-xs text-accent-green hover:underline'
                          }
                        >
                          {user.status === 'active'
                            ? 'Suspend'
                            : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}