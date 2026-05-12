'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import {
  TrendingUp,
  LayoutDashboard,
  Radio,
  Zap,
  Activity,
  BarChart2,
  PieChart,
  Shield,
  Brain,
  FileText,
  Bell,
  Settings,
  WifiOff,
  Clock,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { formatCurrency, formatSASTTime } from '@/lib/utils/format'
import { useRealtimeMT5Account } from '@/lib/hooks/useRealtime'
import type { MT5Account, BotInstance } from '@/lib/types/database'

interface SidebarProps {
  userId?: string | null
  mt5Account?: MT5Account | null
  botInstance?: BotInstance | null
}

const navItems = [
  { href: '/dashboard',   label: 'Dashboard',       icon: LayoutDashboard },
  { href: '/live-trading', label: 'Live Trading',   icon: Radio },
  { href: '/signals',     label: 'Signals',          icon: Zap },
  { href: '/performance', label: 'Positions',        icon: Activity },
  { href: '/performance', label: 'Performance',      icon: BarChart2 },
  { href: '/performance', label: 'Analytics',        icon: PieChart },
  { href: '/performance', label: 'Risk Management',  icon: Shield },
  { href: '/performance', label: 'Learning Engine',  icon: Brain },
  { href: '/performance', label: 'Reports',          icon: FileText },
  { href: '/performance', label: 'Alerts',           icon: Bell },
  { href: '/settings',    label: 'Settings',         icon: Settings },
]

export function Sidebar({ userId, mt5Account: initialMt5Account }: SidebarProps) {
  const pathname = usePathname()
  const [logoError, setLogoError] = useState(false)
  const [serverTime, setServerTime] = useState<string>('')

  const { mt5Account } = useRealtimeMT5Account(userId ?? null, initialMt5Account)

  // Update server time every second
  useEffect(() => {
    setServerTime(formatSASTTime())
    const timer = setInterval(() => {
      setServerTime(formatSASTTime())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-border flex flex-col z-30">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 h-20 border-b border-border flex-shrink-0">
        <Link href="/dashboard" className="flex items-center gap-3 w-full">
          {!logoError ? (
            <Image
              src="/logo.png"
              alt="Aurex AI"
              width={40}
              height={40}
              className="flex-shrink-0 rounded-xl"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-900 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-base font-bold text-text-primary leading-tight tracking-wide">
              AUREX AI
            </p>
            <p className="text-[8px] text-text-muted tracking-widest uppercase leading-tight mt-0.5">
              AI Powered Forex Platform
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navItems.map(({ href, label, icon: Icon }, index) => {
          const isActive =
            pathname === href ||
            (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link
              key={`${href}-${label}-${index}`}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150',
                isActive
                  ? 'bg-accent-blue text-white shadow-sm'
                  : 'text-text-secondary hover:text-text-primary hover:bg-white/[0.06]'
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="text-sm font-medium truncate">{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Account section */}
      {mt5Account && (
        <div className="border-t border-border p-4 flex-shrink-0 space-y-3">
          {/* Account header row */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">
              Account
            </span>
            {mt5Account.connected && (
              <span className="text-[9px] font-bold text-accent-green bg-accent-green/15 px-1.5 py-0.5 rounded uppercase tracking-wider">
                LIVE
              </span>
            )}
          </div>

          {/* Broker server */}
          {mt5Account.broker_server && (
            <p className="text-xs font-semibold text-text-primary truncate leading-tight">
              {mt5Account.broker_server}
            </p>
          )}

          {/* Account stats */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-text-muted">Account ID</span>
              <span className="text-[10px] text-text-primary font-mono">{mt5Account.account_number}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-text-muted">Balance</span>
              <span className="text-[10px] text-text-primary font-num font-semibold">
                {formatCurrency(mt5Account.balance)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-text-muted">Equity</span>
              <span className="text-[10px] text-text-primary font-num">
                {formatCurrency(mt5Account.equity)}
              </span>
            </div>
          </div>

          {/* Server time */}
          <div className="flex items-center gap-1.5 text-[10px] text-text-muted pt-1 border-t border-border/60">
            <Clock className="w-3 h-3 flex-shrink-0" />
            <span>Server Time</span>
            <span className="ml-auto font-mono text-text-secondary">{serverTime} UTC</span>
          </div>

          {/* Copyright */}
          <div className="text-[9px] text-text-muted leading-relaxed">
            <p>© 2026 Aurex AI</p>
            <p>All rights reserved</p>
          </div>
        </div>
      )}

      {/* Minimal footer when no account */}
      {!mt5Account && (
        <div className="border-t border-border p-4 flex-shrink-0">
          <div className="flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
            <span className="text-xs text-text-muted">MT5 Disconnected</span>
          </div>
          <div className="text-[9px] text-text-muted mt-3 leading-relaxed">
            <p>© 2026 Aurex AI</p>
            <p>All rights reserved</p>
          </div>
        </div>
      )}
    </aside>
  )
}
