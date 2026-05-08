'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Activity, CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatRelativeTime } from '@/lib/utils/format'
import { cn } from '@/lib/utils/cn'
import type { BotLog, LogLevel } from '@/lib/types/database'

interface RecentActivityProps {
  userId: string
}

const levelConfig: Record<LogLevel, { icon: React.ElementType; color: string; dot: string }> = {
  success: { icon: CheckCircle,    color: 'text-accent-green',   dot: 'bg-accent-green' },
  info:    { icon: Info,           color: 'text-accent-blue',    dot: 'bg-accent-blue' },
  warning: { icon: AlertTriangle,  color: 'text-accent-orange',  dot: 'bg-accent-orange' },
  error:   { icon: XCircle,        color: 'text-accent-red',     dot: 'bg-accent-red' },
  debug:   { icon: Activity,       color: 'text-text-muted',     dot: 'bg-gray-600' },
}

export function RecentActivity({ userId }: RecentActivityProps) {
  const [logs, setLogs] = useState<BotLog[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('bot_logs')
      .select('*')
      .eq('user_id', userId)
      .neq('level', 'debug')
      .order('created_at', { ascending: false })
      .limit(15)

    if (data) setLogs(data)
    setLoading(false)
  }, [userId, supabase])

  useEffect(() => {
    if (!userId) return
    fetchLogs()

    const channel = supabase
      .channel(`bot_logs:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'bot_logs',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const newLog = payload.new as BotLog
          if (newLog.level !== 'debug') {
            setLogs((prev) => [newLog, ...prev].slice(0, 15))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, fetchLogs, supabase])

  return (
    <div className="bg-card border border-border rounded-xl shadow-card flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-accent-purple/15 rounded-lg flex items-center justify-center">
            <Activity className="w-4 h-4 text-accent-purple" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Recent Activity</h3>
            <p className="text-xs text-text-muted">Bot log feed</p>
          </div>
        </div>
        <Link
          href="/dashboard/logs"
          className="text-xs text-accent-blue hover:underline"
        >
          View all
        </Link>
      </div>

      {/* Log items */}
      <div className="flex-1 divide-y divide-border/30 overflow-y-auto max-h-80">
        {loading ? (
          <div className="flex items-center justify-center h-24 text-text-muted text-sm">
            Loading activity…
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-24 text-text-muted">
            <Activity className="w-8 h-8 opacity-20 mb-2" />
            <p className="text-sm">No activity yet</p>
          </div>
        ) : (
          logs.map((log) => {
            const cfg = levelConfig[log.level] ?? levelConfig.info
            const Icon = cfg.icon
            return (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3 hover:bg-white/[0.02] transition-colors">
                {/* Dot / icon */}
                <div className="flex-shrink-0 mt-0.5">
                  <span className={cn('inline-block w-2 h-2 rounded-full', cfg.dot)} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className={cn('text-sm leading-snug', cfg.color === 'text-text-muted' ? 'text-text-secondary' : cfg.color)}>
                    {log.message}
                  </p>
                  {log.context && Object.keys(log.context).length > 0 && (
                    <p className="text-[10px] text-text-muted mt-0.5 font-mono truncate">
                      {JSON.stringify(log.context).slice(0, 80)}
                    </p>
                  )}
                </div>

                {/* Time */}
                <div className="flex-shrink-0 text-[10px] text-text-muted whitespace-nowrap">
                  {formatRelativeTime(log.created_at)}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
