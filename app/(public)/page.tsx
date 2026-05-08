import Link from 'next/link'
import {
  TrendingUp, Zap, Shield, BarChart2, Activity, Lock, Globe,
  ArrowRight, Check, ChevronRight, Star, Users, Award
} from 'lucide-react'

export default function HomePage() {
  const features = [
    {
      icon: TrendingUp,
      title: 'MT5 Integration',
      desc: 'Direct integration with MetaTrader 5. Automated order execution, position management, and real-time account synchronization.',
      color: 'text-accent-blue',
      bg: 'bg-accent-blue/10',
    },
    {
      icon: Zap,
      title: 'AI Signal Engine',
      desc: 'Machine-learning signals scored 0–100 with T1/T2/T3 confidence tiers. Multi-timeframe analysis across major pairs.',
      color: 'text-accent-green',
      bg: 'bg-accent-green/10',
    },
    {
      icon: Shield,
      title: 'Risk Management',
      desc: 'Configurable risk per trade, daily loss limits, max position caps, and automatic stop-loss enforcement.',
      color: 'text-accent-orange',
      bg: 'bg-accent-orange/10',
    },
    {
      icon: Globe,
      title: 'Multi-Symbol Trading',
      desc: 'Trade EURUSD, GBPUSD, USDJPY, XAUUSD, and more simultaneously with per-symbol risk controls.',
      color: 'text-accent-purple',
      bg: 'bg-accent-purple/10',
    },
    {
      icon: BarChart2,
      title: 'Real-time Analytics',
      desc: 'Live equity curves, win rate tracking, profit factor analysis, and detailed trade history with export.',
      color: 'text-accent-yellow',
      bg: 'bg-accent-yellow/10',
    },
    {
      icon: Lock,
      title: 'Bank-Grade Security',
      desc: 'AES-256-GCM encryption for credentials. Supabase RLS row isolation. Zero plaintext storage.',
      color: 'text-accent-red',
      bg: 'bg-accent-red/10',
    },
  ]

  const stats = [
    { value: '27+', label: 'Trades Executed' },
    { value: '1.40', label: 'Profit Factor' },
    { value: '2.0', label: 'Avg R:R Ratio' },
    { value: '99.9%', label: 'Uptime' },
  ]

  const plans = [
    {
      name: 'Free',
      price: 'R0',
      period: '/mo',
      desc: 'Get started with manual signals',
      features: [
        '5 signals per day',
        'Basic dashboard',
        'Paper trading mode',
        'Email alerts',
      ],
      cta: 'Get Started Free',
      href: '/register',
      highlight: false,
    },
    {
      name: 'Pro',
      price: 'R299',
      period: '/mo',
      desc: 'Full automation for active traders',
      features: [
        'Unlimited signals',
        'Live MT5 execution',
        'Full risk management',
        'Real-time analytics',
        'AI signal engine',
        'Priority support',
      ],
      cta: 'Start Pro Trial',
      href: '/register',
      highlight: true,
    },
    {
      name: 'Enterprise',
      price: 'R999',
      period: '/mo',
      desc: 'For professional trading firms',
      features: [
        'Everything in Pro',
        'Multi-account support',
        'White-label dashboard',
        'API access',
        'Dedicated support',
        'Custom integrations',
      ],
      cta: 'Contact Sales',
      href: '/contact',
      highlight: false,
    },
  ]

  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* ── Nav ──────────────────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-accent-blue rounded-lg flex items-center justify-center shadow-glow-blue">
                <TrendingUp className="w-4.5 h-4.5 text-white" />
              </div>
              <span className="text-lg font-bold text-text-primary">Aurex AI</span>
            </Link>

            <div className="hidden md:flex items-center gap-6 text-sm text-text-secondary">
              <Link href="#features" className="hover:text-text-primary transition-colors">Features</Link>
              <Link href="#pricing" className="hover:text-text-primary transition-colors">Pricing</Link>
              <Link href="/about" className="hover:text-text-primary transition-colors">About</Link>
              <Link href="/contact" className="hover:text-text-primary transition-colors">Contact</Link>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="text-sm text-text-secondary hover:text-text-primary transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="flex items-center gap-1.5 bg-accent-blue hover:bg-accent-blue-dark text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
              >
                Get Started
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-24 px-4 overflow-hidden">
        {/* Grid background */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #1f2937 1px, transparent 0)`,
            backgroundSize: '40px 40px',
            opacity: 0.3,
          }}
        />
        {/* Glow effects */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-accent-blue/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-2/3 left-1/4 w-[300px] h-[200px] bg-accent-green/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto text-center">
          {/* Pill badge */}
          <div className="inline-flex items-center gap-2 bg-accent-blue/10 border border-accent-blue/30 rounded-full px-4 py-1.5 text-sm text-accent-blue mb-6">
            <Zap className="w-3.5 h-3.5" />
            AI-Powered Forex Trading — Now Live in South Africa
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary mb-6 leading-tight">
            Trade Smarter with{' '}
            <span className="text-gradient-blue">Aurex AI</span>
          </h1>

          <p className="text-lg text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
            AI-generated trading signals, automated MT5 execution, and real-time risk management.
            Built for South African forex traders who want an edge.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white font-semibold px-8 py-3.5 rounded-xl transition-all duration-150 shadow-glow-blue"
            >
              Start Trading Free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="#features"
              className="flex items-center gap-2 bg-card border border-border hover:border-border-subtle text-text-primary font-medium px-8 py-3.5 rounded-xl transition-all duration-150"
            >
              See Features
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Trust badges */}
          <div className="flex items-center justify-center gap-6 mt-10 text-xs text-text-muted">
            <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-accent-green" />No credit card required</span>
            <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-accent-green" />AES-256 encrypted</span>
            <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-accent-green" />Cancel anytime</span>
          </div>
        </div>
      </section>

      {/* ── Stats ────────────────────────────────────────────── */}
      <section className="border-y border-border bg-card/50 py-12 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-3xl font-bold font-num text-text-primary mb-1">{stat.value}</p>
              <p className="text-sm text-text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section id="features" className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-text-primary mb-3">Everything you need to trade profitably</h2>
            <p className="text-text-secondary max-w-xl mx-auto">
              A complete trading infrastructure built from the ground up for active forex traders.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <div key={f.title} className="bg-card border border-border rounded-xl p-6 hover:border-border-subtle transition-all duration-200 card-glow-blue">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${f.bg}`}>
                  <f.icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <h3 className="text-base font-semibold text-text-primary mb-2">{f.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────────── */}
      <section id="pricing" className="py-24 px-4 bg-card/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-text-primary mb-3">Simple, transparent pricing</h2>
            <p className="text-text-secondary">Start free. Upgrade when you&apos;re ready.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative bg-card rounded-2xl p-7 flex flex-col border transition-all duration-200 ${
                  plan.highlight
                    ? 'border-accent-blue shadow-glow-blue'
                    : 'border-border hover:border-border-subtle'
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent-blue text-white text-xs font-bold px-3 py-1 rounded-full">
                    MOST POPULAR
                  </div>
                )}
                <div className="mb-5">
                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1">{plan.name}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-text-primary">{plan.price}</span>
                    <span className="text-text-muted text-sm">{plan.period}</span>
                  </div>
                  <p className="text-sm text-text-secondary mt-1">{plan.desc}</p>
                </div>

                <ul className="space-y-2.5 flex-1 mb-6">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2.5 text-sm text-text-secondary">
                      <Check className="w-4 h-4 text-accent-green flex-shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.href}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                    plan.highlight
                      ? 'bg-accent-blue hover:bg-accent-blue-dark text-white'
                      : 'bg-border hover:bg-border-subtle text-text-primary'
                  }`}
                >
                  {plan.cta}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="py-24 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="w-14 h-14 bg-accent-blue/15 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <TrendingUp className="w-7 h-7 text-accent-blue" />
          </div>
          <h2 className="text-3xl font-bold text-text-primary mb-4">Ready to automate your trading?</h2>
          <p className="text-text-secondary mb-8">
            Join traders using Aurex AI to execute disciplined, AI-driven strategies on MetaTrader 5.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white font-semibold px-8 py-3.5 rounded-xl transition-all duration-150 shadow-glow-blue"
          >
            Create Your Free Account
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-border py-10 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-accent-blue rounded-md flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-text-primary">Aurex AI</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-text-muted">
            <Link href="/privacy" className="hover:text-text-secondary transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-text-secondary transition-colors">Terms</Link>
            <Link href="/contact" className="hover:text-text-secondary transition-colors">Contact</Link>
            <Link href="/login" className="hover:text-text-secondary transition-colors">Login</Link>
          </div>
          <p className="text-xs text-text-muted">
            &copy; {new Date().getFullYear()} Aurex AI. aurexai.co.za
          </p>
        </div>
      </footer>
    </div>
  )
}
