-- ============================================================
-- AUREX AI — Seed Data
-- Run AFTER schema.sql and rls.sql
-- ============================================================

-- ── NOTE: Replace 'ADMIN_USER_UUID' with the actual auth.users UUID ──
-- To get it: SELECT id FROM auth.users WHERE email = 'your-admin@email.com';

-- Admin profile (update the UUID after creating the user via Supabase Auth)
-- INSERT INTO profiles (id, email, full_name, role, status)
-- VALUES (
--   'ADMIN_USER_UUID',
--   'admin@aurexai.co.za',
--   'Aurex Admin',
--   'admin',
--   'active'
-- )
-- ON CONFLICT (id) DO UPDATE SET role = 'admin';

-- ── Sample subscription plans reference ──────────────────────
-- (These are just comments for reference — actual user subs are created on signup)

-- Plan limits reference:
-- free:       5 signals/day,  1 symbol,   60s scan interval
-- starter:    50 signals/day, 5 symbols,  30s scan interval
-- pro:        unlimited,      10 symbols, 15s scan interval
-- enterprise: unlimited,      all symbols, 5s scan interval

-- ── Helper: Create a test user subscription ──────────────────
-- After creating a user in Supabase Auth dashboard:
-- INSERT INTO subscriptions (user_id, plan, status)
-- VALUES ('USER_UUID_HERE', 'pro', 'active');

-- ── Sample risk profile for testing ─────────────────────────
-- INSERT INTO risk_profiles (
--   user_id, risk_pct, max_open_trades, max_daily_trades,
--   max_daily_loss_pct, max_sl_pips, max_lot_size, symbols, trading_mode
-- ) VALUES (
--   'USER_UUID_HERE',
--   1.0, 3, 5, 5.0, 80, 1.0,
--   ARRAY['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD'],
--   'conservative'
-- );

-- ── Sample bot instance ──────────────────────────────────────
-- INSERT INTO bot_instances (user_id, status)
-- VALUES ('USER_UUID_HERE', 'stopped');

-- ── Verification queries ─────────────────────────────────────
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

SELECT COUNT(*) as profile_count FROM profiles;
