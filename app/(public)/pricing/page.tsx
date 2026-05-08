import Link from 'next/link'
import { Check, X, TrendingUp, ArrowRight } from 'lucide-react'

export const metadata = { title: 'Pricing | Aurex AI' }

interface Feature {
  name: string
  free: boolean | string
  pro: boolean | string
  enterprise: boolean | string
}

const features: Feature[] = [
  { name: 'Daily signals',               free: '5 per day',       pro: 'Unlimited',   enterprise: 'Unlimited' },
  { name: 'Live MT5 execution',          free: false,             pro: true,          enterprise: true },
  { name: 'AI signal engine (T1-T3)',    free: 'T3 only',         pro: true,          enterprise: true },
  { name: 'Risk management system',      free: 'Basic',           pro: 'Advanced',    enterprise: 'Custom' },
  { name: 'Symbol coverage',             free: '1 symbol',        pro: '10+ symbols', enterprise: 'All symbols' },
  { name: 'Real-time equity curve',      free: false,             pro: true,          enterprise: true },
  { name: 'Performance analytics',       free: 'Basic',           pro: 'Full',        enterprise: 'Full + Export' },
  { name: 'Trade history',               free: '30 days',         pro: '1 year',      enterprise: 'Unlimited' },
  { name: 'Alerts & notifications',      free: 'Email only',      pro: 'Email + Push',enterprise: 'All channels' },
  { name: 'Bot scan interval',           free: '60s',             pro: '15s',         enterprise: '5s' },
  { name: 'API access',                  free: false,             pro: false,         enterprise: true },
  { name: 'Multi-account support',       free: false,             pro: false,         enterprise: true },
  { name: 'White-label dashboard',       free: false,             pro: false,         enterprise: true },
  { name: 'Dedicated support',           free: false,             pro: false,         enterprise: true },
  { name: 'Custom integrations',         free: false,             pro: false,         enterprise: true },
  { name: 'SLA guarantee',              free: false,             pro: '99.5%',       enterprise: '99.9%' },
]

function FeatureCell({ value }: { value: boolean | string }) {
  if (value === true) return <Check className="w-4 h-4 text-accent-green mx-auto" />
  if (value === false) return <X className="w-4 h-4 text-text-muted mx-auto" />
  return <span className="text-xs text-text-secondary text-center">{value}</span>
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* Nav */}
      <nav className="border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-accent-blue rounded-lg flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-text-primary">Aurex AI</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-text-secondary hover:text-text-primary">Sign in</Link>
            <Link href="/register" className="bg-accent-blue hover:bg-accent-blue-dark text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Header */}
      <section className="py-20 px-4 text-center">
        <h1 className="text-4xl font-bold text-text-primary mb-4">Compare Plans</h1>
        <p className="text-text-secondary max-w-xl mx-auto">
          Choose the plan that fits your trading goals. Upgrade or downgrade at any time.
        </p>
      </section>

      {/* Plan cards */}
      <div className="max-w-5xl mx-auto px-4 mb-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { name: 'Free', price: 'R0', period: '/mo', cta: 'Get Started', href: '/register', highlight: false, desc: 'For exploring the platform' },
            { name: 'Pro', price: 'R299', period: '/mo', cta: 'Start Free Trial', href: '/register', highlight: true, desc: 'For active traders' },
            { name: 'Enterprise', price: 'R999', period: '/mo', cta: 'Contact Sales', href: '/contact', highlight: false, desc: 'For trading firms' },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`relative bg-card border rounded-2xl p-6 text-center flex flex-col transition-all duration-200 ${
                plan.highlight ? 'border-accent-blue shadow-glow-blue' : 'border-border hover:border-border-subtle'
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent-blue text-white text-xs font-bold px-3 py-1 rounded-full">
                  MOST POPULAR
                </div>
              )}
              <p className="text-xs text-text-muted uppercase tracking-wider mb-2">{plan.name}</p>
              <div className="flex items-baseline justify-center gap-1 mb-1">
                <span className="text-3xl font-bold font-num text-text-primary">{plan.price}</span>
                <span className="text-text-muted text-sm">{plan.period}</span>
              </div>
              <p className="text-xs text-text-muted mb-5">{plan.desc}</p>
              <Link
                href={plan.href}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium text-sm transition-all ${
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

      {/* Comparison table */}
      <div className="max-w-5xl mx-auto px-4 pb-24">
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-4 text-sm font-semibold text-text-primary w-1/2">Feature</th>
                  <th className="px-4 py-4 text-center text-sm font-semibold text-text-muted">Free</th>
                  <th className="px-4 py-4 text-center text-sm font-semibold text-accent-blue">Pro</th>
                  <th className="px-4 py-4 text-center text-sm font-semibold text-accent-purple">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {features.map((feat, i) => (
                  <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-3.5 text-sm text-text-secondary">{feat.name}</td>
                    <td className="px-4 py-3.5 text-center"><FeatureCell value={feat.free} /></td>
                    <td className="px-4 py-3.5 text-center"><FeatureCell value={feat.pro} /></td>
                    <td className="px-4 py-3.5 text-center"><FeatureCell value={feat.enterprise} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ note */}
        <div className="mt-10 text-center">
          <p className="text-sm text-text-muted">
            All plans include AES-256 encryption, Supabase row-level security, and 99.5%+ platform uptime.{' '}
            <Link href="/contact" className="text-accent-blue hover:underline">Contact us</Link> with any questions.
          </p>
        </div>
      </div>
    </div>
  )
}
