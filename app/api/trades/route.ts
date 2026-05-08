import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient() as any

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)

    // Pagination
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20')))
    const offset = (page - 1) * limit

    // Filters
    const symbol = searchParams.get('symbol')
    const status = searchParams.get('status')
    const direction = searchParams.get('direction')
    const from = searchParams.get('from')   // ISO date
    const to = searchParams.get('to')       // ISO date
    const sort = searchParams.get('sort') ?? 'created_at'
    const order = searchParams.get('order') === 'asc' ? true : false

    let query = supabase
      .from('trades')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)

    // Apply filters
    if (symbol) query = query.eq('symbol', symbol.toUpperCase())
    if (status) query = query.eq('status', status)
    if (direction) query = query.eq('direction', direction.toUpperCase())
    if (from) query = query.gte('created_at', from)
    if (to) query = query.lte('created_at', to)

    // Validate sort column (whitelist)
    const allowedSorts = ['created_at', 'opened_at', 'closed_at', 'pnl_zar', 'symbol', 'score']
    const sortCol = allowedSorts.includes(sort) ? sort : 'created_at'

    query = query
      .order(sortCol, { ascending: order })
      .range(offset, offset + limit - 1)

    const { data: trades, count, error } = await query

    if (error) {
      console.error('Trades fetch error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Compute summary stats
    const closedTrades = trades?.filter((t: any) => t.status === 'closed') ?? []
    const totalPnl = closedTrades.reduce((sum: number, t: any) => sum + (t.pnl_zar ?? 0), 0)
    const wins = closedTrades.filter((t: any) => (t.pnl_zar ?? 0) > 0).length
    const winRate = closedTrades.length > 0 ? wins / closedTrades.length : 0

    return NextResponse.json({
      trades: trades ?? [],
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
      summary: {
        total_pnl: totalPnl,
        win_rate: winRate,
        total_trades: closedTrades.length,
        winning_trades: wins,
      },
    })
  } catch (error) {
    console.error('Trades route error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
