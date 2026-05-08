import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const AUTH_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password']
const DASHBOARD_ROUTES = ['/dashboard', '/settings', '/performance', '/live-trading', '/signals']
const ADMIN_PREFIX = '/admin'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  // Create Supabase client that can set/read cookies
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  // getUser() verifies the JWT with Supabase on every request — required for security checks.
  // getSession() only reads the cookie without server verification.
  const { data: { user } } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  const redirectTo = (path: string) =>
    NextResponse.redirect(new URL(path, request.url))

  // ── Auth routes: redirect authenticated users to dashboard ──────────────
  if (AUTH_ROUTES.some((r) => pathname.startsWith(r))) {
    if (user) return redirectTo('/dashboard')
    return response
  }

  // ── Protected dashboard routes ──────────────────────────────────────────
  if (DASHBOARD_ROUTES.some((r) => pathname.startsWith(r))) {
    if (!user) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirectTo', pathname)
      return NextResponse.redirect(loginUrl)
    }
    return response
  }

  // ── Admin routes — server-verified user + DB role check ─────────────────
  if (pathname.startsWith(ADMIN_PREFIX)) {
    if (!user) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirectTo', pathname)
      return NextResponse.redirect(loginUrl)
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    if (!profile || (profile as any).role !== 'admin') {
      return redirectTo('/dashboard')
    }
    return response
  }

  // ── Admin API routes ────────────────────────────────────────────────────
  if (pathname.startsWith('/api/admin/')) {
    if (!user) {
      return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { 'Content-Type': 'application/json' },
      })
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    if (!profile || (profile as any).role !== 'admin') {
      return new NextResponse(JSON.stringify({ error: 'Forbidden' }), {
        status: 403, headers: { 'Content-Type': 'application/json' },
      })
    }
  }

  // ── Protected API routes ────────────────────────────────────────────────
  if (
    pathname.startsWith('/api/bot/') ||
    pathname.startsWith('/api/mt5/') ||
    pathname.startsWith('/api/trades/')
  ) {
    if (!user) {
      return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { 'Content-Type': 'application/json' },
      })
    }
  }

  return response
}

export const config = {
  matcher: [
    // Match all paths except static files and Next.js internals
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
