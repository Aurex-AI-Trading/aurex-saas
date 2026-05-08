import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: {
    default: 'Aurex AI — AI-Powered Forex Trading',
    template: '%s | Aurex AI',
  },
  description:
    'Aurex AI is an intelligent forex trading platform powered by machine learning. Automate your MT5 trading with AI-generated signals, real-time risk management, and advanced analytics.',
  keywords: ['forex trading', 'AI trading', 'MT5', 'automated trading', 'signals', 'South Africa'],
  authors: [{ name: 'Aurex AI', url: 'https://aurexai.co.za' }],
  creator: 'Aurex AI',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://aurexai.co.za'),
  openGraph: {
    type: 'website',
    locale: 'en_ZA',
    url: 'https://aurexai.co.za',
    title: 'Aurex AI — AI-Powered Forex Trading',
    description: 'Automate your forex trading with AI-powered signals and risk management.',
    siteName: 'Aurex AI',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aurex AI — AI-Powered Forex Trading',
    description: 'Automate your forex trading with AI-powered signals and risk management.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0d1117',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} dark`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-background text-text-primary antialiased min-h-screen">
        {children}
        <Toaster
          position="top-right"
          gutter={8}
          toastOptions={{
            duration: 4000,
            style: {
              background: '#161b27',
              color: '#f9fafb',
              border: '1px solid #1f2937',
              borderRadius: '0.75rem',
              fontSize: '0.875rem',
              padding: '12px 16px',
            },
            success: {
              iconTheme: { primary: '#10b981', secondary: '#161b27' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#161b27' },
            },
          }}
        />
      </body>
    </html>
  )
}
