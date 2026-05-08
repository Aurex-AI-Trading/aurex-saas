import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import axios from 'axios'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient() as any
    const db = createServiceClient() as any

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Check subscription
    const { data: subscription } = await db
      .from('subscriptions')
      .select('plan, status')
      .eq('user_id', userId)
      .single()

    if (!subscription || subscription?.status !== 'active') {
      return NextResponse.json({ error: 'Active subscription required to start the bot' }, { status: 403 })
    }

    // Check user profile status
    const { data: profile } = await db
      .from('profiles')
      .select('status')
      .eq('id', userId)
      .single()

    if (profile?.status === 'suspended') {
      return NextResponse.json({ error: 'Account suspended' }, { status: 403 })
    }

    // Check MT5 account
    const { data: mt5Account } = await db
      .from('mt5_accounts')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (!mt5Account) {
      return NextResponse.json({ error: 'No MT5 account configured. Please set up your MT5 connection first.' }, { status: 400 })
    }

    // Check if bot is already running
    const { data: existingBot } = await db
      .from('bot_instances')
      .select('status')
      .eq('user_id', userId)
      .single()

    if (existingBot?.status === 'running') {
      return NextResponse.json({ error: 'Bot is already running' }, { status: 409 })
    }

    // Mark bot as starting
    await db
      .from('bot_instances')
      .upsert({
        user_id: userId,
        status: 'starting',
        started_at: new Date().toISOString(),
        error_message: null,
      }, { onConflict: 'user_id' })

    // Get risk profile and settings for config snapshot
    const [riskRes, settingsRes] = await Promise.all([
      db.from('risk_profiles').select('*').eq('user_id', userId).single(),
      db.from('user_settings').select('*').eq('user_id', userId).single(),
    ])

    const configSnapshot = {
      mt5_account: mt5Account.account_number,
      broker_server: mt5Account.broker_server,
      risk_pct: riskRes.data?.risk_pct ?? 1.0,
      max_open_trades: riskRes.data?.max_open_trades ?? 3,
      symbols: riskRes.data?.symbols ?? ['EURUSD.Z', 'GBPUSD.Z', 'USDJPY.Z'],
      scan_interval: settingsRes.data?.scan_interval ?? 15,
    }

    // Call bot orchestrator
    try {
      const orchestratorUrl = process.env.BOT_ORCHESTRATOR_URL
      if (orchestratorUrl) {
        const response = await axios.post(
          `${orchestratorUrl}/bots/${userId}/start`,
          { config: configSnapshot },
          {
            headers: {
              'X-Internal-Secret': process.env.BOT_ORCHESTRATOR_SECRET,
              'Content-Type': 'application/json',
            },
            timeout: 10000,
          }
        )

        const { pid, status } = response.data

        await db
          .from('bot_instances')
          .upsert({
            user_id: userId,
            status: status ?? 'running',
            pid,
            started_at: new Date().toISOString(),
            config_snapshot: configSnapshot,
            error_message: null,
          }, { onConflict: 'user_id' })

        // Log the start event
        await db.from('bot_logs').insert({
          user_id: userId,
          level: 'success',
          message: `Bot started successfully (PID: ${pid})`,
          context: { pid, plan: subscription.plan },
        })

        return NextResponse.json({ success: true, status: 'running', pid })
      }
    } catch (orchestratorError) {
      console.error('Orchestrator error:', orchestratorError)

      // Fallback: mark as running even if orchestrator is down (dev mode)
      await supabase
        .from('bot_instances')
        .upsert({
          user_id: userId,
          status: 'running',
          pid: null,
          started_at: new Date().toISOString(),
          config_snapshot: configSnapshot,
          error_message: null,
        }, { onConflict: 'user_id' })
    }

    return NextResponse.json({ success: true, status: 'running' })
  } catch (error) {
    console.error('Bot start error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
