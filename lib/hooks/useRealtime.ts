'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Trade, Signal, OpenPosition, BotInstance, MT5Account } from '@/lib/types/database'

type RealtimeEvent = 'INSERT' | 'UPDATE' | 'DELETE'

interface RealtimePayload<T> {
  eventType: RealtimeEvent
  new: T
  old: Partial<T>
}

// ── Trades ───────────────────────────────────────────────────

export function useRealtimeTrades(userId: string | null) {
  const [trades, setTrades] = useState<Trade[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchTrades = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data } = await supabase
      .from('trades')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (data) setTrades(data)
    setLoading(false)
  }, [userId, supabase])

  useEffect(() => {
    if (!userId) return
    fetchTrades()

    const channel = supabase
      .channel(`trades:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trades',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const p = payload as unknown as RealtimePayload<Trade>
          if (p.eventType === 'INSERT') {
            setTrades((prev) => [p.new, ...prev])
          } else if (p.eventType === 'UPDATE') {
            setTrades((prev) =>
              prev.map((t) => (t.id === p.new.id ? p.new : t))
            )
          } else if (p.eventType === 'DELETE') {
            setTrades((prev) => prev.filter((t) => t.id !== p.old.id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, fetchTrades, supabase])

  return { trades, loading, refetch: fetchTrades }
}

// ── Signals ──────────────────────────────────────────────────

export function useRealtimeSignals(userId: string | null) {
  const [signals, setSignals] = useState<Signal[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchSignals = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data } = await supabase
      .from('signals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)

    if (data) setSignals(data)
    setLoading(false)
  }, [userId, supabase])

  useEffect(() => {
    if (!userId) return
    fetchSignals()

    const channel = supabase
      .channel(`signals:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'signals',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const p = payload as unknown as RealtimePayload<Signal>
          if (p.eventType === 'INSERT') {
            setSignals((prev) => [p.new, ...prev])
          } else if (p.eventType === 'UPDATE') {
            setSignals((prev) =>
              prev.map((s) => (s.id === p.new.id ? p.new : s))
            )
          } else if (p.eventType === 'DELETE') {
            setSignals((prev) => prev.filter((s) => s.id !== p.old.id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, fetchSignals, supabase])

  return { signals, loading, refetch: fetchSignals }
}

// ── Open Positions ────────────────────────────────────────────

export function useRealtimePositions(userId: string | null) {
  const [positions, setPositions] = useState<OpenPosition[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchPositions = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data } = await supabase
      .from('open_positions')
      .select('*')
      .eq('user_id', userId)
      .order('opened_at', { ascending: false })

    if (data) setPositions(data)
    setLoading(false)
  }, [userId, supabase])

  useEffect(() => {
    if (!userId) return
    fetchPositions()

    const channel = supabase
      .channel(`positions:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'open_positions',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const p = payload as unknown as RealtimePayload<OpenPosition>
          if (p.eventType === 'INSERT') {
            setPositions((prev) => [p.new, ...prev])
          } else if (p.eventType === 'UPDATE') {
            setPositions((prev) =>
              prev.map((pos) => (pos.id === p.new.id ? p.new : pos))
            )
          } else if (p.eventType === 'DELETE') {
            setPositions((prev) => prev.filter((pos) => pos.id !== p.old.id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, fetchPositions, supabase])

  return { positions, loading, refetch: fetchPositions }
}

// ── Bot Status ────────────────────────────────────────────────

export function useRealtimeBotStatus(userId: string | null) {
  const [botInstance, setBotInstance] = useState<BotInstance | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchBot = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data } = await supabase
      .from('bot_instances')
      .select('*')
      .eq('user_id', userId)
      .single()

    setBotInstance(data)
    setLoading(false)
  }, [userId, supabase])

  useEffect(() => {
    if (!userId) return
    fetchBot()

    const channel = supabase
      .channel(`bot:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bot_instances',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const p = payload as unknown as RealtimePayload<BotInstance>
          if (p.eventType === 'DELETE') {
            setBotInstance(null)
          } else {
            setBotInstance(p.new)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, fetchBot, supabase])

  return { botInstance, loading, refetch: fetchBot }
}

// ── MT5 Account ───────────────────────────────────────────────

export function useRealtimeMT5Account(userId: string | null, initial?: MT5Account | null) {
  const [mt5Account, setMt5Account] = useState<MT5Account | null>(initial ?? null)
  const supabase = createClient()

  const fetchAccount = useCallback(async () => {
    if (!userId) return
    const { data } = await supabase
      .from('mt5_accounts')
      .select('*')
      .eq('user_id', userId)
      .single()
    setMt5Account(data)
  }, [userId, supabase])

  useEffect(() => {
    if (!userId) return
    if (!initial) fetchAccount()

    const channel = supabase
      .channel(`mt5:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mt5_accounts',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const p = payload as unknown as RealtimePayload<MT5Account>
          if (p.eventType === 'DELETE') {
            setMt5Account(null)
          } else {
            setMt5Account(p.new)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, supabase])

  return { mt5Account, refetch: fetchAccount }
}

// ── Alerts ────────────────────────────────────────────────────

export function useRealtimeAlerts(userId: string | null) {
  const [unreadCount, setUnreadCount] = useState(0)
  const supabase = createClient()

  const fetchCount = useCallback(async () => {
    if (!userId) return
    const { count } = await supabase
      .from('alerts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false)

    setUnreadCount(count ?? 0)
  }, [userId, supabase])

  useEffect(() => {
    if (!userId) return
    fetchCount()

    const channel = supabase
      .channel(`alerts:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'alerts',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchCount()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, fetchCount, supabase])

  return { unreadCount, refetch: fetchCount }
}
