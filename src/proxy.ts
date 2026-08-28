import { createServerClient, parseCookieHeader } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return parseCookieHeader(request.cookies.toString())
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
      cookieOptions: {
        // SameSite=Lax is the @supabase/ssr default. Secure is required in
        // production; HttpOnly stays disabled because the browser client
        // (createBrowserClient) must read the session cookie via document.cookie.
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      },
    }
  )

  // Refresh session before route handlers run
  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const isProtected =
    pathname === '/' ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/usuarios') ||
    pathname.startsWith('/catalogo') ||
    pathname.startsWith('/perfil')
  const isGuestOnly = pathname.startsWith('/login')

  // Guard: redirect unauthenticated users on protected routes
  if (isProtected && !user) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/login'
    if (
      pathname.startsWith('/dashboard') ||
      pathname.startsWith('/usuarios') ||
      pathname.startsWith('/catalogo') ||
      pathname.startsWith('/perfil')
    ) {
      redirectUrl.searchParams.set('redirectTo', pathname)
    } else {
      redirectUrl.searchParams.delete('redirectTo')
    }
    return NextResponse.redirect(redirectUrl)
  }

  // Guard: redirect authenticated users away from auth pages
  if (isGuestOnly && user) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/dashboard'
    return NextResponse.redirect(redirectUrl)
  }

  return response
}

export const config = {
  matcher: [
    // Match protected routes only, exclude static files and public assets
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}