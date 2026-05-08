'use client'

import { useState, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, TrendingUp, Loader2, AlertCircle, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const router = useRouter()
  const supabase = createClient()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const passwordStrength = () => {
    if (!password) return 0
    let strength = 0
    if (password.length >= 8) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[0-9]/.test(password)) strength++
    if (/[^A-Za-z0-9]/.test(password)) strength++
    return strength
  }

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong']
  const strengthColor = ['', 'bg-accent-red', 'bg-accent-orange', 'bg-accent-blue', 'bg-accent-green']

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (!acceptTerms) {
      setError('You must accept the Terms of Service to continue.')
      return
    }

    setLoading(true)

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (signUpError) {
        setError(
          signUpError.message.includes('already registered')
            ? 'An account with this email already exists. Please sign in.'
            : signUpError.message
        )
        return
      }

      if (data.user) {
        await Promise.allSettled([
          supabase.from('subscriptions').insert([{
            user_id: data.user.id,
            plan: 'free',
            status: 'active',
          }] as any),
          supabase.from('risk_profiles').insert([{
            user_id: data.user.id,
            risk_pct: 1.0,
            max_open_trades: 3,
            max_daily_trades: 5,
            max_daily_loss_pct: 5.0,
            max_sl_pips: 80,
            max_lot_size: 1.0,
            symbols: ['EURUSD.Z', 'GBPUSD.Z', 'USDJPY.Z'],
            trading_mode: 'conservative',
          }] as any),
          supabase.from('user_settings').insert([{
            user_id: data.user.id,
            notifications_email: true,
            notifications_push: false,
            scan_interval: 15,
            theme: 'dark',
            timezone: 'Africa/Johannesburg',
          }] as any),
        ])

        if (data.session) {
          toast.success('Account created successfully!')
          router.push('/dashboard')
          router.refresh()
        } else {
          setSuccess(true)
        }
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-accent-green/15 rounded-full mb-4">
            <CheckCircle className="w-8 h-8 text-accent-green" />
          </div>
          <h1 className="text-xl font-semibold text-text-primary mb-2">Check your email</h1>
          <p className="text-text-secondary text-sm mb-6">
            We sent a confirmation link to{' '}
            <strong className="text-text-primary">{email}</strong>.
            Click the link to activate your account.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center w-full bg-accent-blue hover:bg-accent-blue-dark text-white font-medium py-2.5 rounded-lg transition-colors"
          >
            Back to login
          </Link>
        </div>
      </div>
    )
  }

  const strength = passwordStrength()

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #1f2937 1px, transparent 0)',
          backgroundSize: '32px 32px',
          opacity: 0.4,
        }}
      />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-accent-blue rounded-xl flex items-center justify-center shadow-glow-blue">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-text-primary tracking-tight">Aurex AI</span>
          </div>
          <p className="text-text-secondary text-sm">Create your free trading account</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-card">
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-text-primary">Get started for free</h1>
            <p className="text-text-secondary text-sm mt-1">No credit card required</p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 bg-accent-red/10 border border-accent-red/30 rounded-lg p-3 mb-5 text-sm text-accent-red">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full name */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-text-secondary mb-1.5">
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="John Smith"
                className="input-dark"
                disabled={loading}
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-text-secondary mb-1.5">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-dark"
                disabled={loading}
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-text-secondary mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="input-dark pr-10"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-colors ${i <= strength ? strengthColor[strength] : 'bg-border'}`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-text-muted">{strengthLabel[strength]}</p>
                </div>
              )}
            </div>

            {/* Confirm password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-text-secondary mb-1.5">
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-dark pr-10"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Terms */}
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-border bg-background accent-accent-blue flex-shrink-0"
                disabled={loading}
              />
              <span className="text-sm text-text-secondary">
                I agree to the{' '}
                <Link href="/terms" className="text-accent-blue hover:text-accent-blue-light transition-colors">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="text-accent-blue hover:text-accent-blue-light transition-colors">
                  Privacy Policy
                </Link>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !acceptTerms}
              className="w-full flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark
                         disabled:opacity-60 disabled:cursor-not-allowed
                         text-white font-medium py-2.5 rounded-lg transition-colors duration-150 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating account…
                </>
              ) : (
                'Create free account'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-text-secondary mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-accent-blue hover:text-accent-blue-light font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-text-muted mt-6">
          &copy; {new Date().getFullYear()} Aurex AI. All rights reserved.
        </p>
      </div>
    </div>
  )
}
