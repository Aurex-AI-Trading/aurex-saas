// ============================================================
// Aurex AI — Database TypeScript Types
// ============================================================

export type UserRole = 'user' | 'admin'
export type UserStatus = 'active' | 'suspended' | 'pending'
export type SubscriptionPlan = 'free' | 'starter' | 'pro' | 'enterprise'
export type SubscriptionStatus = 'active' | 'inactive' | 'cancelled' | 'past_due' | 'trialing'
export type BotStatus = 'running' | 'stopped' | 'error' | 'starting' | 'stopping'
export type TradeDirection = 'BUY' | 'SELL'
export type TradeStatus = 'open' | 'closed' | 'cancelled' | 'partial'
export type SignalStatus = 'pending' | 'executed' | 'blocked' | 'expired' | 'cancelled'
export type TradeTier = 'T1' | 'T2' | 'T3'
export type LogLevel = 'info' | 'warning' | 'error' | 'debug' | 'success'
export type TradingMode = 'aggressive' | 'conservative' | 'balanced'
export type AlertType = 'info' | 'success' | 'warning' | 'error' | 'trade' | 'signal' | 'risk'

// ── Row types ───────────────────────────────────────────────

export interface Profile {
  id: string
  full_name: string | null
  email: string | null
  avatar_url: string | null
  role: UserRole
  status: UserStatus
  created_at: string
  updated_at: string
}

export interface Subscription {
  id: string
  user_id: string
  plan: SubscriptionPlan
  status: SubscriptionStatus
  stripe_customer_id: string | null
  stripe_sub_id: string | null
  stripe_price_id: string | null
  current_period_start: string | null
  current_period_end: string | null
  trial_end: string | null
  cancel_at_period_end: boolean
  created_at: string
  updated_at: string
}

export interface BotInstance {
  id: string
  user_id: string
  status: BotStatus
  pid: number | null
  last_heartbeat: string | null
  error_message: string | null
  uptime_seconds: number
  config_snapshot: Record<string, unknown>
  started_at: string | null
  stopped_at: string | null
  created_at: string
  updated_at: string
}

export interface MT5Account {
  id: string
  user_id: string
  account_number: string
  broker_server: string
  encrypted_password: string
  balance: number
  equity: number
  margin: number
  free_margin: number
  margin_level: number
  leverage: number
  currency: string
  connected: boolean
  last_sync: string | null
  created_at: string
  updated_at: string
}

export interface Trade {
  id: string
  user_id: string
  symbol: string
  direction: TradeDirection
  entry_price: number | null
  exit_price: number | null
  sl: number | null
  tp: number | null
  lot_size: number | null
  status: TradeStatus
  pnl_zar: number
  pnl_pips: number
  rr_ratio: number | null
  score: number | null
  confidence: number | null
  tier: TradeTier | null
  mt5_ticket: number | null
  signal_id: string | null
  rejection_reason: string | null
  commission: number
  swap: number
  opened_at: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
}

export interface OpenPosition {
  id: string
  user_id: string
  symbol: string
  direction: TradeDirection
  lot_size: number | null
  entry_price: number | null
  current_price: number | null
  sl: number | null
  tp: number | null
  unrealized_pnl: number
  unrealized_pips: number
  mt5_ticket: number | null
  trade_id: string | null
  opened_at: string | null
  created_at: string
  updated_at: string
}

export interface Signal {
  id: string
  user_id: string
  symbol: string
  direction: TradeDirection
  score: number | null
  confidence: number | null
  entry_price: number | null
  sl: number | null
  tp: number | null
  rr_ratio: number | null
  status: SignalStatus
  rejection_reason: string | null
  tier: TradeTier | null
  timeframe: string | null
  strategy: string | null
  indicators: Record<string, unknown>
  trade_id: string | null
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface DailyAnalytics {
  id: string
  user_id: string
  date: string
  win_rate: number
  profit_factor: number
  total_trades: number
  winning_trades: number
  losing_trades: number
  gross_profit: number
  gross_loss: number
  total_pnl: number
  max_drawdown_pct: number
  best_trade: number
  worst_trade: number
  created_at: string
  updated_at: string
}

export interface EquitySnapshot {
  id: string
  user_id: string
  balance: number
  equity: number
  drawdown: number
  timestamp: string
  created_at: string
  updated_at: string
}

export interface BotLog {
  id: string
  user_id: string
  level: LogLevel
  message: string
  context: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface RiskProfile {
  id: string
  user_id: string
  risk_pct: number
  max_open_trades: number
  max_daily_trades: number
  max_daily_loss_pct: number
  max_sl_pips: number
  max_lot_size: number
  min_score: number
  min_confidence: number
  symbols: string[]
  trading_mode: TradingMode
  created_at: string
  updated_at: string
}

export interface UserSettings {
  id: string
  user_id: string
  notifications_email: boolean
  notifications_push: boolean
  notifications_trades: boolean
  notifications_signals: boolean
  notifications_alerts: boolean
  scan_interval: number
  theme: string
  timezone: string
  language: string
  created_at: string
  updated_at: string
}

export interface Alert {
  id: string
  user_id: string
  type: AlertType
  title: string
  message: string
  read: boolean
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
}

// ── Insert types ─────────────────────────────────────────────

export type ProfileInsert = Omit<Profile, 'created_at' | 'updated_at'>
export type SubscriptionInsert = Omit<Subscription, 'id' | 'created_at' | 'updated_at'>
export type BotInstanceInsert = Omit<BotInstance, 'id' | 'created_at' | 'updated_at'>
export type MT5AccountInsert = Omit<MT5Account, 'id' | 'created_at' | 'updated_at'>
export type TradeInsert = Omit<Trade, 'id' | 'created_at' | 'updated_at'>
export type OpenPositionInsert = Omit<OpenPosition, 'id' | 'created_at' | 'updated_at'>
export type SignalInsert = Omit<Signal, 'id' | 'created_at' | 'updated_at'>
export type DailyAnalyticsInsert = Omit<DailyAnalytics, 'id' | 'created_at' | 'updated_at'>
export type EquitySnapshotInsert = Omit<EquitySnapshot, 'id' | 'created_at' | 'updated_at'>
export type BotLogInsert = Omit<BotLog, 'id' | 'created_at' | 'updated_at'>
export type RiskProfileInsert = Omit<RiskProfile, 'id' | 'created_at' | 'updated_at'>
export type UserSettingsInsert = Omit<UserSettings, 'id' | 'created_at' | 'updated_at'>
export type AlertInsert = Omit<Alert, 'id' | 'created_at' | 'updated_at'>

// ── Update types ─────────────────────────────────────────────

export type ProfileUpdate = Partial<ProfileInsert>
export type SubscriptionUpdate = Partial<SubscriptionInsert>
export type BotInstanceUpdate = Partial<BotInstanceInsert>
export type MT5AccountUpdate = Partial<MT5AccountInsert>
export type TradeUpdate = Partial<TradeInsert>
export type OpenPositionUpdate = Partial<OpenPositionInsert>
export type SignalUpdate = Partial<SignalInsert>
export type DailyAnalyticsUpdate = Partial<DailyAnalyticsInsert>
export type EquitySnapshotUpdate = Partial<EquitySnapshotInsert>
export type BotLogUpdate = Partial<BotLogInsert>
export type RiskProfileUpdate = Partial<RiskProfileInsert>
export type UserSettingsUpdate = Partial<UserSettingsInsert>
export type AlertUpdate = Partial<AlertInsert>

// ── Supabase Database interface ──────────────────────────────

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: ProfileInsert
        Update: ProfileUpdate
      }
      subscriptions: {
        Row: Subscription
        Insert: SubscriptionInsert
        Update: SubscriptionUpdate
      }
      bot_instances: {
        Row: BotInstance
        Insert: BotInstanceInsert
        Update: BotInstanceUpdate
      }
      mt5_accounts: {
        Row: MT5Account
        Insert: MT5AccountInsert
        Update: MT5AccountUpdate
      }
      trades: {
        Row: Trade
        Insert: TradeInsert
        Update: TradeUpdate
      }
      open_positions: {
        Row: OpenPosition
        Insert: OpenPositionInsert
        Update: OpenPositionUpdate
      }
      signals: {
        Row: Signal
        Insert: SignalInsert
        Update: SignalUpdate
      }
      daily_analytics: {
        Row: DailyAnalytics
        Insert: DailyAnalyticsInsert
        Update: DailyAnalyticsUpdate
      }
      equity_snapshots: {
        Row: EquitySnapshot
        Insert: EquitySnapshotInsert
        Update: EquitySnapshotUpdate
      }
      bot_logs: {
        Row: BotLog
        Insert: BotLogInsert
        Update: BotLogUpdate
      }
      risk_profiles: {
        Row: RiskProfile
        Insert: RiskProfileInsert
        Update: RiskProfileUpdate
      }
      user_settings: {
        Row: UserSettings
        Insert: UserSettingsInsert
        Update: UserSettingsUpdate
      }
      alerts: {
        Row: Alert
        Insert: AlertInsert
        Update: AlertUpdate
      }
    }
    Functions: {
      is_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
    }
  }
}
