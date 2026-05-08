import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient() as any

    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { data: adminProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (adminProfile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

    const serviceClient = createServiceClient()

    const { searchParams } = new URL(request.url)

    const page = Math.max(
      1,
      parseInt(searchParams.get('page') ?? '1')
    )

    const limit = Math.min(
      100,
      parseInt(searchParams.get('limit') ?? '25')
    )

    const offset = (page - 1) * limit

    const search = searchParams.get('search')
    const status = searchParams.get('status')

    let query = (serviceClient as any)
      .from('profiles')
      .select(
        `
        *,
        subscriptions (plan, status),
        bot_instances (status, last_heartbeat, uptime_seconds),
        mt5_accounts (
          account_number,
          broker_server,
          connected,
          balance,
          equity
        )
      `,
        { count: 'exact' }
      )

    if (search) {
      query = query.or(
        `email.ilike.%${search}%,full_name.ilike.%${search}%`
      )
    }

    if (status) {
      query = query.eq('status', status)
    }

    query = query
      .order('created_at', {
        ascending: false,
      })
      .range(offset, offset + limit - 1)

    const {
      data: users,
      count,
      error,
    } = await query

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    const { count: runningBotsCount } =
      await (serviceClient as any)
        .from('bot_instances')
        .select('*', {
          count: 'exact',
          head: true,
        })
        .eq('status', 'running')

    const today = new Date()
      .toISOString()
      .split('T')[0]

    const { data: tradesTodayData } =
      await (serviceClient as any)
        .from('trades')
        .select('pnl_zar')
        .gte('created_at', `${today}T00:00:00`)

    const totalTradesToday =
      (tradesTodayData as any[])?.length ?? 0

    const platformPnl =
      ((tradesTodayData as any[])?.reduce(
        (sum, t) =>
          sum + (t.pnl_zar ?? 0),
        0
      )) ?? 0

    return NextResponse.json({
      users: users ?? [],

      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil(
          (count ?? 0) / limit
        ),
      },

      stats: {
        total_users: count ?? 0,
        active_bots: runningBotsCount ?? 0,
        trades_today: totalTradesToday,
        platform_pnl: platformPnl,
      },
    })
  } catch (error) {
    console.error(
      'Admin users GET error:',
      error
    )

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest
) {
  try {
    const supabase = createClient() as any

    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { data: adminProfile } =
      await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single()

    if (adminProfile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

    const body = await request.json()

    const { user_id, action } = body

    if (!user_id || !action) {
      return NextResponse.json(
        {
          error:
            'user_id and action are required',
        },
        { status: 400 }
      )
    }

    const serviceClient =
      createServiceClient()

    switch (action) {
      case 'suspend': {
        await (serviceClient as any)
          .from('profiles')
          .update({
            status: 'suspended',
          })
          .eq('id', user_id)

        await (serviceClient as any)
          .from('bot_instances')
          .update({
            status: 'stopped',
            stopped_at:
              new Date().toISOString(),
          })
          .eq('user_id', user_id)

        return NextResponse.json({
          success: true,
          message: 'User suspended',
        })
      }

      case 'activate': {
        await (serviceClient as any)
          .from('profiles')
          .update({
            status: 'active',
          })
          .eq('id', user_id)

        return NextResponse.json({
          success: true,
          message: 'User activated',
        })
      }

      case 'promote_admin': {
        await (serviceClient as any)
          .from('profiles')
          .update({
            role: 'admin',
          })
          .eq('id', user_id)

        return NextResponse.json({
          success: true,
          message:
            'User promoted to admin',
        })
      }

      case 'demote_admin': {
        if (user_id === session.user.id) {
          return NextResponse.json(
            {
              error:
                'Cannot demote yourself',
            },
            { status: 400 }
          )
        }

        await (serviceClient as any)
          .from('profiles')
          .update({
            role: 'user',
          })
          .eq('id', user_id)

        return NextResponse.json({
          success: true,
          message:
            'Admin demoted to user',
        })
      }

      default:
        return NextResponse.json(
          { error: 'Unknown action' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error(
      'Admin users PATCH error:',
      error
    )

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}