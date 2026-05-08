import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { encrypt } from '@/lib/utils/encryption'
import axios from 'axios'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const connectSchema = z.object({
  account_number: z.string().min(1).max(20),
  password: z.string().optional(),
  broker_server: z.string().min(1).max(100),
})

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient() as any
    const db = createServiceClient() as any

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    const body = await request.json()
    const parsed = connectSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { account_number, password, broker_server } = parsed.data

    // Check if account already exists
    const { data: existing } = await db
      .from('mt5_accounts')
      .select('*')
      .eq('user_id', userId)
      .single()

    // Encrypt password
    let encryptedPassword: string
    if (password) {
      encryptedPassword = encrypt(password)
    } else if (existing?.encrypted_password) {
      encryptedPassword = existing.encrypted_password
    } else {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 })
    }

    // Attempt MT5 connection test via orchestrator or bridge
    let connected = false
    let balance = existing?.balance ?? 0
    let equity = existing?.equity ?? 0
    let leverage = existing?.leverage ?? 100
    let currency = existing?.currency ?? 'ZAR'

    try {
      const orchestratorUrl = process.env.BOT_ORCHESTRATOR_URL
      if (orchestratorUrl) {
        const testRes = await axios.post(
          `${orchestratorUrl}/mt5/test`,
          { account_number, broker_server, user_id: userId },
          {
            headers: {
              'X-Internal-Secret': process.env.BOT_ORCHESTRATOR_SECRET,
              'Content-Type': 'application/json',
            },
            timeout: 15000,
          }
        )
        connected = testRes.data.connected ?? false
        balance = testRes.data.balance ?? balance
        equity = testRes.data.equity ?? equity
        leverage = testRes.data.leverage ?? leverage
        currency = testRes.data.currency ?? currency
      }
    } catch {
      connected = false
    }

    // Upsert the account record
    const accountData = {
      user_id: userId,
      account_number,
      broker_server,
      encrypted_password: encryptedPassword,
      connected,
      balance,
      equity,
      leverage,
      currency,
      last_sync: connected ? new Date().toISOString() : null,
    }

    let account
    if (existing) {
      const { data, error: updateErr } = await db
        .from('mt5_accounts')
        .update(accountData)
        .eq('user_id', userId)
        .select()
        .single()
      if (updateErr) throw new Error(updateErr.message)
      account = data
    } else {
      const { data, error: insertErr } = await db
        .from('mt5_accounts')
        .insert(accountData)
        .select()
        .single()
      if (insertErr) throw new Error(insertErr.message)
      account = data
    }

    // Log
    await db.from('bot_logs').insert({
      user_id: userId,
      level: connected ? 'success' : 'warning',
      message: connected
        ? `MT5 account ${account_number} connected to ${broker_server}`
        : `MT5 credentials saved for ${account_number} — connection pending`,
      context: { account_number, broker_server, connected },
    })

    // Return account without encrypted password
    const { encrypted_password: _pw, ...safeAccount } = account ?? {}

    return NextResponse.json({
      success: true,
      connected,
      account: safeAccount,
    })
  } catch (error) {
    console.error('MT5 connect error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
