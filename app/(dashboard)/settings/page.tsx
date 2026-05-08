'use client'

import { useState, useEffect, FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Shield,
  Monitor,
  User,
  Wifi,
  WifiOff,
  Loader2,
  CheckCircle,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react'

import { cn } from '@/lib/utils/cn'
import toast from 'react-hot-toast'

type Tab = 'mt5' | 'risk' | 'bot' | 'account'

const SYMBOLS = [
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'USDCHF',
  'AUDUSD',
  'NZDUSD',
  'USDCAD',
  'XAUUSD',
]

export default function SettingsPage() {
  const supabase = createClient()

  const [tab, setTab] = useState<Tab>('mt5')
  const [userId, setUserId] = useState<string | null>(null)

  const [mt5Account, setMt5Account] = useState<any>(null)

  const [mt5Form, setMt5Form] = useState({
    account_number: '',
    password: '',
    broker_server: '',
  })

  const [showMt5Password, setShowMt5Password] =
    useState(false)

  const [mt5Loading, setMt5Loading] = useState(false)

  const [riskProfile, setRiskProfile] = useState<any>(null)

  const [riskForm, setRiskForm] = useState({
    risk_pct: '1.0',
    max_open_trades: '3',
    max_daily_trades: '5',
    max_daily_loss_pct: '5.0',
    max_sl_pips: '80',
    max_lot_size: '1.0',
    min_score: '65.0',
    min_confidence: '70.0',
    trading_mode: 'conservative',
    symbols: [
      'EURUSD',
      'GBPUSD',
      'USDJPY',
      'USDCHF',
      'AUDUSD',
    ],
  })

  const [riskLoading, setRiskLoading] = useState(false)

  const [userSettings, setUserSettings] =
    useState<any>(null)

  const [settingsForm, setSettingsForm] = useState({
    scan_interval: '15',
    notifications_email: true,
    notifications_push: false,
    notifications_trades: true,
    notifications_signals: true,
    timezone: 'Africa/Johannesburg',
  })

  const [settingsLoading, setSettingsLoading] =
    useState(false)

  const [profile, setProfile] = useState<any>(null)

  const [profileForm, setProfileForm] = useState({
    full_name: '',
  })

  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new_pass: '',
    confirm: '',
  })

  const [profileLoading, setProfileLoading] =
    useState(false)

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      setUserId(user.id)

      const [
        mt5Res,
        riskRes,
        settingsRes,
        profileRes,
      ] = await Promise.all([
        supabase
          .from('mt5_accounts')
          .select('*')
          .eq('user_id', user.id)
          .single(),

        supabase
          .from('risk_profiles')
          .select('*')
          .eq('user_id', user.id)
          .single(),

        supabase
          .from('user_settings')
          .select('*')
          .eq('user_id', user.id)
          .single(),

        supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single(),
      ])

      const mt5Data = (mt5Res as any)?.data
      const riskData = (riskRes as any)?.data
      const settingsData = (settingsRes as any)?.data
      const profileData = (profileRes as any)?.data

      if (mt5Data) {
        setMt5Account(mt5Data)

        setMt5Form({
          account_number: mt5Data.account_number,
          password: '',
          broker_server: mt5Data.broker_server,
        })
      }

      if (riskData) {
        setRiskProfile(riskData)

        setRiskForm({
          risk_pct: String(riskData.risk_pct),
          max_open_trades: String(
            riskData.max_open_trades
          ),
          max_daily_trades: String(
            riskData.max_daily_trades
          ),
          max_daily_loss_pct: String(
            riskData.max_daily_loss_pct
          ),
          max_sl_pips: String(riskData.max_sl_pips),
          max_lot_size: String(riskData.max_lot_size),
          min_score: String(riskData.min_score),
          min_confidence: String(
            riskData.min_confidence
          ),
          trading_mode: riskData.trading_mode,
          symbols: riskData.symbols,
        })
      }

      if (settingsData) {
        setUserSettings(settingsData)

        setSettingsForm({
          scan_interval: String(
            settingsData.scan_interval
          ),
          notifications_email:
            settingsData.notifications_email,
          notifications_push:
            settingsData.notifications_push,
          notifications_trades:
            settingsData.notifications_trades,
          notifications_signals:
            settingsData.notifications_signals,
          timezone: settingsData.timezone,
        })
      }

      if (profileData) {
        setProfile(profileData)

        setProfileForm({
          full_name: profileData.full_name ?? '',
        })
      }
    }

    load()
  }, [supabase])

  async function handleMt5Submit(e: FormEvent) {
    e.preventDefault()
    if (!mt5Form.account_number || !mt5Form.broker_server) {
      toast.error('Account number and broker server are required.')
      return
    }
    setMt5Loading(true)
    try {
      const res = await fetch('/api/mt5/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mt5Form),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error ?? 'Failed to save MT5 details.')
        return
      }
      setMt5Account(json.account)
      setMt5Form((f) => ({ ...f, password: '' }))
      toast.success(
        json.connected
          ? 'MT5 connected successfully!'
          : 'MT5 credentials saved. Connection will be verified when the bot starts.'
      )
    } catch {
      toast.error('An unexpected error occurred.')
    } finally {
      setMt5Loading(false)
    }
  }

  async function handleRiskSubmit(e: FormEvent) {
    e.preventDefault()
    if (!userId) return
    setRiskLoading(true)
    try {
      const payload = {
        risk_pct:           parseFloat(riskForm.risk_pct),
        max_open_trades:    parseInt(riskForm.max_open_trades),
        max_daily_trades:   parseInt(riskForm.max_daily_trades),
        max_daily_loss_pct: parseFloat(riskForm.max_daily_loss_pct),
        max_sl_pips:        parseInt(riskForm.max_sl_pips),
        max_lot_size:       parseFloat(riskForm.max_lot_size),
        min_score:          parseFloat(riskForm.min_score),
        min_confidence:     parseFloat(riskForm.min_confidence),
        trading_mode:       riskForm.trading_mode,
        symbols:            riskForm.symbols,
        updated_at:         new Date().toISOString(),
      }
      const { error } = riskProfile
        ? await (supabase.from('risk_profiles') as any).update(payload).eq('user_id', userId)
        : await (supabase.from('risk_profiles') as any).insert({ ...payload, user_id: userId })
      if (error) throw new Error(error.message)
      toast.success('Risk settings saved.')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save risk settings.')
    } finally {
      setRiskLoading(false)
    }
  }

  async function handleSettingsSubmit(e: FormEvent) {
    e.preventDefault()
    if (!userId) return
    setSettingsLoading(true)
    try {
      const payload = {
        scan_interval:          parseInt(settingsForm.scan_interval),
        notifications_email:    settingsForm.notifications_email,
        notifications_push:     settingsForm.notifications_push,
        notifications_trades:   settingsForm.notifications_trades,
        notifications_signals:  settingsForm.notifications_signals,
        timezone:               settingsForm.timezone,
        updated_at:             new Date().toISOString(),
      }
      const { error } = userSettings
        ? await (supabase.from('user_settings') as any).update(payload).eq('user_id', userId)
        : await (supabase.from('user_settings') as any).insert({ ...payload, user_id: userId })
      if (error) throw new Error(error.message)
      toast.success('Bot settings saved.')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings.')
    } finally {
      setSettingsLoading(false)
    }
  }

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault()
    if (!userId) return
    setProfileLoading(true)
    try {
      const { error } = await (supabase.from('profiles') as any)
        .update({ full_name: profileForm.full_name, updated_at: new Date().toISOString() })
        .eq('id', userId)
      if (error) throw new Error(error.message)
      toast.success('Profile updated.')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile.')
    } finally {
      setProfileLoading(false)
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault()
    if (passwordForm.new_pass !== passwordForm.confirm) {
      toast.error('New passwords do not match.')
      return
    }
    if (passwordForm.new_pass.length < 8) {
      toast.error('Password must be at least 8 characters.')
      return
    }
    setProfileLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: passwordForm.new_pass })
      if (error) throw new Error(error.message)
      setPasswordForm({ current: '', new_pass: '', confirm: '' })
      toast.success('Password updated.')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update password.')
    } finally {
      setProfileLoading(false)
    }
  }

  const tabs = [
    { key: 'mt5',     label: 'MT5 Connection',   icon: Wifi },
    { key: 'risk',    label: 'Risk Management',   icon: Shield },
    { key: 'bot',     label: 'Bot Config',        icon: Monitor },
    { key: 'account', label: 'Account',           icon: User },
  ]

  const inputClass = 'input-dark'

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Settings</h1>
        <p className="text-sm text-text-muted mt-0.5">Manage your trading configuration</p>
      </div>

      <div className="flex gap-1 bg-card border border-border rounded-xl p-1">
        {tabs.map((tabItem) => {
          const Icon = tabItem.icon
          return (
            <button
              key={tabItem.key}
              onClick={() => setTab(tabItem.key as Tab)}
              className={cn(
                'flex items-center gap-2 flex-1 justify-center py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                tab === tabItem.key
                  ? 'bg-accent-blue text-white shadow-sm'
                  : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:block">{tabItem.label}</span>
            </button>
          )
        })}
      </div>

      {/* ── MT5 Connection ─────────────────────────────────────────── */}
      {tab === 'mt5' && (
        <form onSubmit={handleMt5Submit} className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className={cn(
            'flex items-center gap-3 p-3 rounded-lg text-sm font-medium',
            mt5Account?.connected
              ? 'bg-accent-green/10 border border-accent-green/30 text-accent-green'
              : 'bg-border/60 border border-border text-text-muted'
          )}>
            {mt5Account?.connected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {mt5Account?.connected
              ? `Connected — ${mt5Account.broker_server} (${mt5Account.account_number})`
              : 'Not connected — configure your MT5 account below'}
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Account Number</label>
            <input type="text" value={mt5Form.account_number}
              onChange={(e) => setMt5Form({ ...mt5Form, account_number: e.target.value })}
              className={inputClass} placeholder="e.g. 54864671" disabled={mt5Loading} />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Broker Server</label>
            <input type="text" value={mt5Form.broker_server}
              onChange={(e) => setMt5Form({ ...mt5Form, broker_server: e.target.value })}
              className={inputClass} placeholder="e.g. HFMCapital-Demo" disabled={mt5Loading} />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Password</label>
            <div className="relative">
              <input type={showMt5Password ? 'text' : 'password'} value={mt5Form.password}
                onChange={(e) => setMt5Form({ ...mt5Form, password: e.target.value })}
                placeholder={mt5Account ? '••••••••  (leave blank to keep current)' : 'MT5 account password'}
                className={cn(inputClass, 'pr-10')} disabled={mt5Loading} />
              <button type="button" onClick={() => setShowMt5Password(!showMt5Password)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" tabIndex={-1}>
                {showMt5Password ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={mt5Loading}
            className="w-full flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition-colors">
            {mt5Loading ? <><Loader2 className="w-4 h-4 animate-spin" />Connecting…</> : (mt5Account ? 'Update & Reconnect' : 'Connect MT5 Account')}
          </button>
        </form>
      )}

      {/* ── Risk Management ────────────────────────────────────────── */}
      {tab === 'risk' && (
        <form onSubmit={handleRiskSubmit} className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-text-primary mb-2">Risk Parameters</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Risk per Trade (%)', key: 'risk_pct', step: '0.1' },
              { label: 'Max Open Trades', key: 'max_open_trades', step: '1' },
              { label: 'Max Daily Trades', key: 'max_daily_trades', step: '1' },
              { label: 'Daily Loss Limit (%)', key: 'max_daily_loss_pct', step: '0.5' },
              { label: 'Max SL (pips)', key: 'max_sl_pips', step: '1' },
              { label: 'Max Lot Size', key: 'max_lot_size', step: '0.01' },
              { label: 'Min Score', key: 'min_score', step: '1' },
              { label: 'Min Confidence (%)', key: 'min_confidence', step: '1' },
            ].map(({ label, key, step }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>
                <input type="number" step={step} value={(riskForm as any)[key]}
                  onChange={(e) => setRiskForm((f) => ({ ...f, [key]: e.target.value }))}
                  className={inputClass} disabled={riskLoading} />
              </div>
            ))}
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Trading Mode</label>
            <select value={riskForm.trading_mode}
              onChange={(e) => setRiskForm((f) => ({ ...f, trading_mode: e.target.value }))}
              className={inputClass} disabled={riskLoading}>
              <option value="aggressive">Aggressive (small account)</option>
              <option value="conservative">Conservative (larger capital)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">Symbols to Trade</label>
            <div className="flex flex-wrap gap-2">
              {SYMBOLS.map((s) => (
                <button key={s} type="button"
                  onClick={() => setRiskForm((f) => ({
                    ...f,
                    symbols: f.symbols.includes(s) ? f.symbols.filter((x) => x !== s) : [...f.symbols, s],
                  }))}
                  className={cn('px-3 py-1 rounded-lg text-xs font-medium border transition-colors',
                    riskForm.symbols.includes(s)
                      ? 'bg-accent-blue/20 border-accent-blue/40 text-accent-blue'
                      : 'bg-border/40 border-border text-text-muted hover:text-text-primary'
                  )}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" disabled={riskLoading}
            className="w-full flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-60 text-white font-medium py-2.5 rounded-lg transition-colors">
            {riskLoading ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</> : <><Save className="w-4 h-4" />Save Risk Settings</>}
          </button>
        </form>
      )}

      {/* ── Bot Config ─────────────────────────────────────────────── */}
      {tab === 'bot' && (
        <form onSubmit={handleSettingsSubmit} className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-text-primary mb-2">Bot Configuration</h2>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Scan Interval (seconds)</label>
            <input type="number" step="1" min="5" max="300" value={settingsForm.scan_interval}
              onChange={(e) => setSettingsForm((f) => ({ ...f, scan_interval: e.target.value }))}
              className={inputClass} disabled={settingsLoading} />
            <p className="text-xs text-text-muted mt-1">How often the bot scans each symbol. Default: 15s</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Timezone</label>
            <select value={settingsForm.timezone}
              onChange={(e) => setSettingsForm((f) => ({ ...f, timezone: e.target.value }))}
              className={inputClass} disabled={settingsLoading}>
              <option value="Africa/Johannesburg">Africa/Johannesburg (SAST UTC+2)</option>
              <option value="UTC">UTC</option>
              <option value="Europe/London">Europe/London</option>
              <option value="America/New_York">America/New_York</option>
            </select>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-medium text-text-secondary">Notifications</p>
            {([
              ['notifications_email',   'Email notifications'],
              ['notifications_trades',  'Trade execution alerts'],
              ['notifications_signals', 'Signal detection alerts'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={(settingsForm as any)[key]}
                  onChange={(e) => setSettingsForm((f) => ({ ...f, [key]: e.target.checked }))}
                  className="w-4 h-4 rounded border-border accent-accent-blue" disabled={settingsLoading} />
                <span className="text-sm text-text-secondary">{label}</span>
              </label>
            ))}
          </div>
          <button type="submit" disabled={settingsLoading}
            className="w-full flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-60 text-white font-medium py-2.5 rounded-lg transition-colors">
            {settingsLoading ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</> : <><Save className="w-4 h-4" />Save Bot Config</>}
          </button>
        </form>
      )}

      {/* ── Account ────────────────────────────────────────────────── */}
      {tab === 'account' && (
        <div className="space-y-5">
          <form onSubmit={handleProfileSubmit} className="bg-card border border-border rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-text-primary">Profile</h2>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Full Name</label>
              <input type="text" value={profileForm.full_name}
                onChange={(e) => setProfileForm((f) => ({ ...f, full_name: e.target.value }))}
                className={inputClass} disabled={profileLoading} />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
              <input type="email" value={profile?.email ?? ''} className={cn(inputClass, 'opacity-60')} disabled />
              <p className="text-xs text-text-muted mt-1">Email cannot be changed here.</p>
            </div>
            <button type="submit" disabled={profileLoading}
              className="w-full flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-60 text-white font-medium py-2.5 rounded-lg transition-colors">
              {profileLoading ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</> : <><Save className="w-4 h-4" />Update Profile</>}
            </button>
          </form>

          <form onSubmit={handlePasswordSubmit} className="bg-card border border-border rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-text-primary">Change Password</h2>
            {(['new_pass', 'confirm'] as const).map((key) => (
              <div key={key}>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">
                  {key === 'new_pass' ? 'New Password' : 'Confirm New Password'}
                </label>
                <input type="password" value={passwordForm[key]}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, [key]: e.target.value }))}
                  className={inputClass} disabled={profileLoading} />
              </div>
            ))}
            <button type="submit" disabled={profileLoading}
              className="w-full flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-60 text-white font-medium py-2.5 rounded-lg transition-colors">
              {profileLoading ? <><Loader2 className="w-4 h-4 animate-spin" />Updating…</> : <><CheckCircle className="w-4 h-4" />Change Password</>}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}