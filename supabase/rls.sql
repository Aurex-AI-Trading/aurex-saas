-- ============================================================
-- AUREX AI — Row Level Security Policies
-- Run AFTER schema.sql
-- ============================================================

-- ══════════════════════════════════════════════════════════════
-- TABLE: profiles
-- ══════════════════════════════════════════════════════════════
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  USING (id = auth.uid() OR is_admin());

CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (id = auth.uid() OR is_admin())
  WITH CHECK (id = auth.uid() OR is_admin());

CREATE POLICY "profiles_delete_admin"
  ON profiles FOR DELETE
  USING (is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: subscriptions
-- ══════════════════════════════════════════════════════════════
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "subscriptions_select_own"
  ON subscriptions FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "subscriptions_insert_own"
  ON subscriptions FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "subscriptions_update_own"
  ON subscriptions FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "subscriptions_delete_admin"
  ON subscriptions FOR DELETE
  USING (is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: bot_instances
-- ══════════════════════════════════════════════════════════════
ALTER TABLE bot_instances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bot_instances_select_own"
  ON bot_instances FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "bot_instances_insert_own"
  ON bot_instances FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "bot_instances_update_own"
  ON bot_instances FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "bot_instances_delete_own"
  ON bot_instances FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: mt5_accounts
-- ══════════════════════════════════════════════════════════════
ALTER TABLE mt5_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mt5_accounts_select_own"
  ON mt5_accounts FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "mt5_accounts_insert_own"
  ON mt5_accounts FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "mt5_accounts_update_own"
  ON mt5_accounts FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "mt5_accounts_delete_own"
  ON mt5_accounts FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: trades
-- ══════════════════════════════════════════════════════════════
ALTER TABLE trades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "trades_select_own"
  ON trades FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "trades_insert_own"
  ON trades FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "trades_update_own"
  ON trades FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "trades_delete_own"
  ON trades FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: open_positions
-- ══════════════════════════════════════════════════════════════
ALTER TABLE open_positions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "open_positions_select_own"
  ON open_positions FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "open_positions_insert_own"
  ON open_positions FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "open_positions_update_own"
  ON open_positions FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "open_positions_delete_own"
  ON open_positions FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: signals
-- ══════════════════════════════════════════════════════════════
ALTER TABLE signals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "signals_select_own"
  ON signals FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "signals_insert_own"
  ON signals FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "signals_update_own"
  ON signals FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "signals_delete_own"
  ON signals FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: daily_analytics
-- ══════════════════════════════════════════════════════════════
ALTER TABLE daily_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "daily_analytics_select_own"
  ON daily_analytics FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "daily_analytics_insert_own"
  ON daily_analytics FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "daily_analytics_update_own"
  ON daily_analytics FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "daily_analytics_delete_own"
  ON daily_analytics FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: equity_snapshots
-- ══════════════════════════════════════════════════════════════
ALTER TABLE equity_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "equity_snapshots_select_own"
  ON equity_snapshots FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "equity_snapshots_insert_own"
  ON equity_snapshots FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "equity_snapshots_update_own"
  ON equity_snapshots FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "equity_snapshots_delete_own"
  ON equity_snapshots FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: bot_logs
-- ══════════════════════════════════════════════════════════════
ALTER TABLE bot_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bot_logs_select_own"
  ON bot_logs FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "bot_logs_insert_own"
  ON bot_logs FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "bot_logs_update_own"
  ON bot_logs FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "bot_logs_delete_own"
  ON bot_logs FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: risk_profiles
-- ══════════════════════════════════════════════════════════════
ALTER TABLE risk_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "risk_profiles_select_own"
  ON risk_profiles FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "risk_profiles_insert_own"
  ON risk_profiles FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "risk_profiles_update_own"
  ON risk_profiles FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "risk_profiles_delete_own"
  ON risk_profiles FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: user_settings
-- ══════════════════════════════════════════════════════════════
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_settings_select_own"
  ON user_settings FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "user_settings_insert_own"
  ON user_settings FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "user_settings_update_own"
  ON user_settings FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "user_settings_delete_own"
  ON user_settings FOR DELETE
  USING (user_id = auth.uid() OR is_admin());

-- ══════════════════════════════════════════════════════════════
-- TABLE: alerts
-- ══════════════════════════════════════════════════════════════
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "alerts_select_own"
  ON alerts FOR SELECT
  USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "alerts_insert_own"
  ON alerts FOR INSERT
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "alerts_update_own"
  ON alerts FOR UPDATE
  USING (user_id = auth.uid() OR is_admin())
  WITH CHECK (user_id = auth.uid() OR is_admin());

CREATE POLICY "alerts_delete_own"
  ON alerts FOR DELETE
  USING (user_id = auth.uid() OR is_admin());
