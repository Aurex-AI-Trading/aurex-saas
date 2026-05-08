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

    // Get current bot state
    const { data: botInstance } = await db
      .from('bot_instances')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (!botInstance || botInstance.status === 'stopped') {
      return NextResponse.json({ error: 'Bot is not running' }, { status: 409 })
    }

    // Mark as stopping immediately
    await db
      .from('bot_instances')
      .update({ status: 'stopping' })
      .eq('user_id', userId)

    // Call orchestrator to stop
    try {
      const orchestratorUrl = process.env.BOT_ORCHESTRATOR_URL
      if (orchestratorUrl) {
        await axios.post(
          `${orchestratorUrl}/bots/${userId}/stop`,
          {},
          {
            headers: {
              'X-Internal-Secret': process.env.BOT_ORCHESTRATOR_SECRET,
            },
            timeout: 10000,
          }
        )
      }
    } catch (orchestratorError) {
      console.error('Orchestrator stop error (non-fatal):', orchestratorError)
    }

    // Update bot instance
    await db
      .from('bot_instances')
      .update({
        status: 'stopped',
        pid: null,
        stopped_at: new Date().toISOString(),
        error_message: null,
      })
      .eq('user_id', userId)

    // Log the stop event
    await db.from('bot_logs').insert({
      user_id: userId,
      level: 'info',
      message: 'Bot stopped by user',
      context: { stopped_at: new Date().toISOString() },
    })

    return NextResponse.json({ success: true, status: 'stopped' })
  } catch (error) {
    console.error('Bot stop error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
