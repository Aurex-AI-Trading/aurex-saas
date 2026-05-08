'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Settings,
  LogOut,
  ChevronDown,
  User,
  Play,
  Square,
  Loader2,
  Clock,
  Target,
  Layers,
  Calendar,
  Shield,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRealtimeAlerts } from '@/lib/hooks/useRealtime'
import { cn } from '@/lib/utils/cn'
import toast from 'react-hot-toast'
import type { Profile, BotInstance, RiskProfile } from '@/lib/types/database'

interface HeaderProps {
  profile: Profile | null
  botInstance?: BotInstance | null
  riskProfile?: RiskProfile | null
  openTradesCount?: number
  tradesTodayCount?: number
}

export function Header({
  profile,
  botInstance,
  riskProfile,
  openTradesCount: _openTradesCount = 0,
  tradesTodayCount: _tradesTodayCount = 0,
}: HeaderProps) {
  const router = useRouter()
  const supabase = createClient()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [botLoading, setBotLoading] = useState(false)
  const { unreadCount } = useRealtimeAlerts(profile?.id ?? null)

  const isRunning = botInstance?.status === 'running'

  async function handleBotToggle() {
    setBotLoading(true)
    try {
      const endpoint = isRunning ? '/api/bot/stop' : '/api/bot/start'
      const res = await fetch(endpoint, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error ?? 'Failed to update bot status.')
      } else {
        toast.success(isRunning ? 'Bot stopped.' : 'Bot started.')
        router.refresh()
      }
    } catch {
      toast.error('An unexpected error occurred.')
    } finally {
      setBotLoading(false)
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    toast.success('Signed out successfully')
    router.push('/login')
  }

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : profile?.email?.[0]?.toUpperCase() ?? 'U'

  const statPills = [
    {
      icon: Clock,
      label: 'Scan Interval',
      value: `${(riskProfile as any)?.scan_interval ?? 15}s`,
      color: 'text-cyan-400',
    },
    {
      icon: Target,
      label: 'Risk per Trade',
      value: `${riskProfile?.risk_pct ?? 1.00}%`,
      color: 'text-accent-blue',
    },
    {
      icon: Layers,
      label: 'Max Open Trades',
      value: `${riskProfile?.max_open_trades ?? 3}`,
      color: 'text-purple-400',
    },
    {
      icon: Calendar,
      label: 'Max Daily Trades',
      value: `${riskProfile?.max_daily_trades ?? 5}`,
      color: 'text-accent-orange',
    },
    {
      icon: Shield,
      label: 'Daily Loss Limit',
      value: `${riskProfile?.max_daily_loss_pct ?? 5.0}%`,
      color: 'text-accent-red',
    },
  ]

  return (
    <header className="fixed top-0 left-64 right-0 h-20 bg-sidebar/95 backdrop-blur-md border-b border-border z-20 flex items-center px-5 gap-4">
      {/* Left: title + bot status + toggle */}
      <div className="flex flex-col justify-center flex-shrink-0">
        <h2 className="text-base font-bold text-accent-green tracking-wide">LIVE TRADING</h2>
        <div className="flex items-center gap-2 mt-0.5">
          <span
            className={cn(
              'w-1.5 h-1.5 rounded-full',
              isRunning ? 'bg-accent-green animate-pulse' : 'bg-gray-500'
            )}
          />
          <span
            className={cn(
              'text-xs font-medium',
              isRunning ? 'text-accent-green' : 'text-text-muted'
            )}
          >
            {isRunning ? 'Bot Active' : 'Bot Stopped'}
          </span>
          <button
            onClick={handleBotToggle}
            disabled={botLoading}
            className={cn(
              'flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ml-2 transition-colors disabled:opacity-50',
              isRunning
                ? 'bg-accent-red/20 text-accent-red hover:bg-accent-red/30'
                : 'bg-accent-green/20 text-accent-green hover:bg-accent-green/30'
            )}
          >
            {botLoading ? (
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
            ) : isRunning ? (
              <Square className="w-2.5 h-2.5" />
            ) : (
              <Play className="w-2.5 h-2.5" />
            )}
            {botLoading ? '…' : isRunning ? 'Stop' : 'Start'}
          </button>
        </div>
      </div>

      {/* Middle: stat pills */}
      <div className="flex items-center gap-1 flex-1 justify-center">
        {statPills.map(({ icon: Icon, label, value, color }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl border border-border/60 bg-white/[0.03] min-w-[90px]"
          >
            <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center mb-0.5', `bg-current/10`)}>
              <Icon className={cn('w-4 h-4', color)} />
            </div>
            <span className="text-[9px] text-text-muted uppercase tracking-wide leading-none">{label}</span>
            <span className="text-sm font-bold text-text-primary font-num mt-0.5">{value}</span>
          </div>
        ))}
      </div>

      {/* Right: alerts, settings, user menu */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Alerts bell */}
        <button
          className="relative p-2 rounded-lg text-text-muted hover:text-text-secondary hover:bg-white/5 transition-all"
          onClick={() => router.push('/settings')}
          title="Alerts"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-accent-red text-white text-[9px] font-bold rounded-full flex items-center justify-center leading-none">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Settings */}
        <button
          className="p-2 rounded-lg text-text-muted hover:text-text-secondary hover:bg-white/5 transition-all"
          onClick={() => router.push('/settings')}
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-lg hover:bg-white/5 transition-all"
          >
            <div className="w-7 h-7 bg-gradient-to-br from-accent-blue to-accent-purple rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-medium text-text-primary leading-none">{profile?.full_name ?? 'User'}</p>
              <p className="text-[9px] text-text-muted capitalize">{profile?.role ?? 'user'}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-text-muted" />
          </button>

          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setUserMenuOpen(false)}
              />
              <div className="absolute right-0 top-full mt-1.5 w-48 bg-card border border-border rounded-xl shadow-card z-50 py-1 overflow-hidden">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-xs font-medium text-text-primary truncate">{profile?.full_name}</p>
                  <p className="text-[10px] text-text-muted truncate">{profile?.email}</p>
                </div>
                <button
                  onClick={() => { setUserMenuOpen(false); router.push('/settings') }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors"
                >
                  <User className="w-4 h-4" />
                  Profile
                </button>
                <button
                  onClick={() => { setUserMenuOpen(false); router.push('/settings') }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </button>
                <div className="border-t border-border mt-1" />
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-accent-red hover:bg-accent-red/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
