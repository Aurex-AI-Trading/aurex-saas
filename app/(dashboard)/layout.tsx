import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()

  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    redirect('/login')
  }

  const userId = session.user.id

  // Fetch all user context in parallel
  const [profileRes, mt5Res, botRes, riskRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('mt5_accounts').select('*').eq('user_id', userId).single(),
    supabase.from('bot_instances').select('*').eq('user_id', userId).single(),
    supabase.from('risk_profiles').select('*').eq('user_id', userId).single(),
  ])

  const profile = profileRes.data
  const mt5Account = mt5Res.data
  const botInstance = botRes.data
  const riskProfile = riskRes.data

  // Check if user is suspended
  if ((profile as any)?.status === 'suspended') {
    redirect('/suspended')
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar userId={userId} mt5Account={mt5Account} botInstance={botInstance} />

      {/* Main area — offset by sidebar width */}
      <div className="flex-1 flex flex-col ml-64 transition-all duration-300">
        <Header
          profile={profile}
          botInstance={botInstance}
          riskProfile={riskProfile}
        />

        {/* Page content */}
        <main className="flex-1 pt-20 p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
