-- ============================================================
-- AUREX AI — Full Database Schema
-- Run this in Supabase SQL Editor (Settings > SQL Editor)
-- ============================================================

-- ── Extensions ──────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Helper: updated_at trigger function ─────────────────────
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ── Helper: is_admin() ──────────────────────────────────────
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ══════════════════════════════════════════════════════════════
-- TABLE: profiles
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS profiles (
  id              uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name       text,
  email           text,
  avatar_url      text,
  role            text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status          text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'pending')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_id ON profiles(id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

CREATE OR REPLACE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ══════════════════════════════════════════════════════════════
-- TABLE: subscriptions
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS subscriptions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan                text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'pro', 'enterprise')),
  status              text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'cancelled', 'past_due', 'trialing')),
  stripe_customer_id  text,
  stripe_sub_id       text,
  stripe_price_id     text,
  current_period_start timestamptz,
  current_period_end   timestamptz,
  trial_end            timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_user_unique ON subscriptions(user_id);

CREATE OR REPLACE TRIGGER subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: bot_instances
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS bot_instances (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status          text NOT NULL DEFAULT 'stopped' CHECK (status IN ('running', 'stopped', 'error', 'starting', 'stopping')),
  pid             integer,
  last_heartbeat  timestamptz,
  error_message   text,
  uptime_seconds  integer DEFAULT 0,
  config_snapshot jsonb DEFAULT '{}',
  started_at      timestamptz,
  stopped_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bot_instances_user_id ON bot_instances(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bot_instances_user_unique ON bot_instances(user_id);

CREATE OR REPLACE TRIGGER bot_instances_updated_at
  BEFORE UPDATE ON bot_instances
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: mt5_accounts
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS mt5_accounts (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_number    text NOT NULL,
  broker_server     text NOT NULL,
  encrypted_password text NOT NULL,
  balance           numeric(18, 2) DEFAULT 0,
  equity            numeric(18, 2) DEFAULT 0,
  margin            numeric(18, 2) DEFAULT 0,
  free_margin       numeric(18, 2) DEFAULT 0,
  margin_level      numeric(10, 4) DEFAULT 0,
  leverage          integer DEFAULT 100,
  currency          text DEFAULT 'ZAR',
  connected         boolean NOT NULL DEFAULT false,
  last_sync         timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mt5_accounts_user_id ON mt5_accounts(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_mt5_accounts_user_unique ON mt5_accounts(user_id);

CREATE OR REPLACE TRIGGER mt5_accounts_updated_at
  BEFORE UPDATE ON mt5_accounts
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: trades
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS trades (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  symbol           text NOT NULL,
  direction        text NOT NULL CHECK (direction IN ('BUY', 'SELL')),
  entry_price      numeric(18, 6),
  exit_price       numeric(18, 6),
  sl               numeric(18, 6),
  tp               numeric(18, 6),
  lot_size         numeric(10, 4),
  status           text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'cancelled', 'partial')),
  pnl_zar          numeric(18, 2) DEFAULT 0,
  pnl_pips         numeric(10, 2) DEFAULT 0,
  rr_ratio         numeric(6, 2),
  score            numeric(6, 2),
  confidence       numeric(6, 2),
  tier             text CHECK (tier IN ('T1', 'T2', 'T3')),
  mt5_ticket       bigint,
  signal_id        uuid,
  rejection_reason text,
  commission       numeric(10, 4) DEFAULT 0,
  swap             numeric(10, 4) DEFAULT 0,
  opened_at        timestamptz,
  closed_at        timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trades_user_id ON trades(user_id);
CREATE INDEX IF NOT EXISTS idx_trades_symbol ON trades(symbol);
CREATE INDEX IF NOT EXISTS idx_trades_status ON trades(status);
CREATE INDEX IF NOT EXISTS idx_trades_opened_at ON trades(opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_trades_mt5_ticket ON trades(mt5_ticket);

CREATE OR REPLACE TRIGGER trades_updated_at
  BEFORE UPDATE ON trades
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: open_positions
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS open_positions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  symbol           text NOT NULL,
  direction        text NOT NULL CHECK (direction IN ('BUY', 'SELL')),
  lot_size         numeric(10, 4),
  entry_price      numeric(18, 6),
  current_price    numeric(18, 6),
  sl               numeric(18, 6),
  tp               numeric(18, 6),
  unrealized_pnl   numeric(18, 2) DEFAULT 0,
  unrealized_pips  numeric(10, 2) DEFAULT 0,
  mt5_ticket       bigint UNIQUE,
  trade_id         uuid REFERENCES trades(id) ON DELETE SET NULL,
  opened_at        timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_open_positions_user_id ON open_positions(user_id);
CREATE INDEX IF NOT EXISTS idx_open_positions_symbol ON open_positions(symbol);

CREATE OR REPLACE TRIGGER open_positions_updated_at
  BEFORE UPDATE ON open_positions
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: signals
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS signals (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  symbol           text NOT NULL,
  direction        text NOT NULL CHECK (direction IN ('BUY', 'SELL')),
  score            numeric(6, 2),
  confidence       numeric(6, 2),
  entry_price      numeric(18, 6),
  sl               numeric(18, 6),
  tp               numeric(18, 6),
  rr_ratio         numeric(6, 2),
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'executed', 'blocked', 'expired', 'cancelled')),
  rejection_reason text,
  tier             text CHECK (tier IN ('T1', 'T2', 'T3')),
  timeframe        text,
  strategy         text,
  indicators       jsonb DEFAULT '{}',
  trade_id         uuid REFERENCES trades(id) ON DELETE SET NULL,
  expires_at       timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_signals_user_id ON signals(user_id);
CREATE INDEX IF NOT EXISTS idx_signals_status ON signals(status);
CREATE INDEX IF NOT EXISTS idx_signals_created_at ON signals(created_at DESC);

CREATE OR REPLACE TRIGGER signals_updated_at
  BEFORE UPDATE ON signals
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: daily_analytics
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS daily_analytics (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date             date NOT NULL,
  win_rate         numeric(6, 4) DEFAULT 0,
  profit_factor    numeric(8, 4) DEFAULT 0,
  total_trades     integer DEFAULT 0,
  winning_trades   integer DEFAULT 0,
  losing_trades    integer DEFAULT 0,
  gross_profit     numeric(18, 2) DEFAULT 0,
  gross_loss       numeric(18, 2) DEFAULT 0,
  total_pnl        numeric(18, 2) DEFAULT 0,
  max_drawdown_pct numeric(8, 4) DEFAULT 0,
  best_trade       numeric(18, 2) DEFAULT 0,
  worst_trade      numeric(18, 2) DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_daily_analytics_user_id ON daily_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_analytics_date ON daily_analytics(date DESC);

CREATE OR REPLACE TRIGGER daily_analytics_updated_at
  BEFORE UPDATE ON daily_analytics
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: equity_snapshots
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS equity_snapshots (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  balance     numeric(18, 2) NOT NULL,
  equity      numeric(18, 2) NOT NULL,
  drawdown    numeric(8, 4) DEFAULT 0,
  timestamp   timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_equity_snapshots_user_id ON equity_snapshots(user_id);
CREATE INDEX IF NOT EXISTS idx_equity_snapshots_timestamp ON equity_snapshots(timestamp DESC);

CREATE OR REPLACE TRIGGER equity_snapshots_updated_at
  BEFORE UPDATE ON equity_snapshots
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: bot_logs
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS bot_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  level       text NOT NULL DEFAULT 'info' CHECK (level IN ('info', 'warning', 'error', 'debug', 'success')),
  message     text NOT NULL,
  context     jsonb DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bot_logs_user_id ON bot_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_bot_logs_level ON bot_logs(level);
CREATE INDEX IF NOT EXISTS idx_bot_logs_created_at ON bot_logs(created_at DESC);

CREATE OR REPLACE TRIGGER bot_logs_updated_at
  BEFORE UPDATE ON bot_logs
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: risk_profiles
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS risk_profiles (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  risk_pct            numeric(6, 4) NOT NULL DEFAULT 1.0,
  max_open_trades     integer NOT NULL DEFAULT 3,
  max_daily_trades    integer NOT NULL DEFAULT 5,
  max_daily_loss_pct  numeric(6, 4) NOT NULL DEFAULT 5.0,
  max_sl_pips         integer NOT NULL DEFAULT 80,
  max_lot_size        numeric(10, 4) NOT NULL DEFAULT 1.0,
  min_score           numeric(6, 2) NOT NULL DEFAULT 65.0,
  min_confidence      numeric(6, 2) NOT NULL DEFAULT 70.0,
  symbols             text[] NOT NULL DEFAULT ARRAY['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD'],
  trading_mode        text NOT NULL DEFAULT 'conservative' CHECK (trading_mode IN ('aggressive', 'conservative', 'balanced')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_risk_profiles_user_id ON risk_profiles(user_id);

CREATE OR REPLACE TRIGGER risk_profiles_updated_at
  BEFORE UPDATE ON risk_profiles
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: user_settings
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS user_settings (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notifications_email   boolean NOT NULL DEFAULT true,
  notifications_push    boolean NOT NULL DEFAULT false,
  notifications_trades  boolean NOT NULL DEFAULT true,
  notifications_signals boolean NOT NULL DEFAULT true,
  notifications_alerts  boolean NOT NULL DEFAULT true,
  scan_interval         integer NOT NULL DEFAULT 15,
  theme                 text NOT NULL DEFAULT 'dark',
  timezone              text NOT NULL DEFAULT 'Africa/Johannesburg',
  language              text NOT NULL DEFAULT 'en',
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);

CREATE OR REPLACE TRIGGER user_settings_updated_at
  BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ══════════════════════════════════════════════════════════════
-- TABLE: alerts
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS alerts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type        text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error', 'trade', 'signal', 'risk')),
  title       text NOT NULL,
  message     text NOT NULL,
  read        boolean NOT NULL DEFAULT false,
  metadata    jsonb DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alerts_user_id ON alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_read ON alerts(read);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at DESC);

CREATE OR REPLACE TRIGGER alerts_updated_at
  BEFORE UPDATE ON alerts
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
