'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberBrowser, setRememberBrowser] = useState(true)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = useCallback(async () => {
    if (isLoading) return

    setError('')

    const cleanEmail = email.trim()
    const cleanPassword = password

    if (!cleanEmail || !cleanPassword) {
      setError('Enter your email and password')
      return
    }

    try {
      setIsLoading(true)

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      })

      if (signInError) {
        throw new Error(signInError.message || 'Login failed')
      }

      if (data.session?.access_token) {
        localStorage.setItem('telecom_token', data.session.access_token)
      }

      if (rememberBrowser) {
        localStorage.setItem('remember_browser', 'true')
      } else {
        localStorage.removeItem('remember_browser')
      }

      router.push('/dashboard')
      router.refresh()
    } catch (err: any) {
      console.error('[login] error:', err)
      setError(err?.message || 'Failed to sign in. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [email, password, rememberBrowser, isLoading, supabase, router])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    await handleLogin()
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-6 sm:px-6 overflow-y-auto">
      <div className="w-full max-w-md">
        <Card className="w-full shadow-xl">
          <CardHeader className="space-y-2 px-5 sm:px-6">
            <div className="flex items-center justify-center mb-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
            </div>

            <CardTitle className="text-center text-2xl sm:text-3xl">Welcome Back</CardTitle>
            <CardDescription className="text-center text-sm sm:text-base">
              Sign in to your TelecomHub account
            </CardDescription>
          </CardHeader>

          <CardContent className="px-5 sm:px-6 pb-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? (
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm break-words">
                  {error}
                </div>
              ) : null}

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="admin@telecom.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="h-12 text-base"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="h-12 text-base"
                />
              </div>

              <label className="flex items-start gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberBrowser}
                  onChange={(e) => setRememberBrowser(e.target.checked)}
                  disabled={isLoading}
                  className="mt-0.5 h-4 w-4 rounded border border-border"
                />
                <span>Remember this browser</span>
              </label>

              <Button
                type="submit"
                onClick={async (e) => {
                  e.preventDefault()
                  await handleLogin()
                }}
                disabled={isLoading}
                className="w-full h-12 text-base touch-manipulation"
              >
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>

              <div className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <Link href="/auth/forgot-password" className="text-primary hover:underline">
                  Forgot password?
                </Link>

                <div className="leading-6">
                  Don&apos;t have an account?{' '}
                  <Link href="/auth/register" className="text-primary hover:underline">
                    Sign up
                  </Link>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-border">
                <p className="text-xs text-muted-foreground text-center mb-2">
                  Demo Credentials
                </p>
                <p className="text-xs text-muted-foreground break-all">Email: admin@telecom.com</p>
                <p className="text-xs text-muted-foreground">Password: password123</p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}