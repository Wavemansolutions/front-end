'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Factor = {
  id: string
  status?: string
  factor_type?: string
}

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [factor, setFactor] = useState<Factor | null>(null)
  const [needs2FA, setNeeds2FA] = useState(false)
  const [rememberBrowser, setRememberBrowser] = useState(true)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = useCallback(async () => {
    if (isLoading) return

    setError('')

    try {
      setIsLoading(true)

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (signInError) throw signInError

      // 🔥 CHECK 2FA
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

      if (aal?.currentLevel === 'aal1' && aal?.nextLevel === 'aal2') {
        const { data: factors } = await supabase.auth.mfa.listFactors()

        const verified = factors?.totp?.find(f => f.status === 'verified')

        if (!verified) {
          throw new Error('2FA enabled but not verified')
        }

        setFactor(verified)
        setNeeds2FA(true)
        return
      }

      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message || 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }, [email, password, isLoading, supabase, router])

  const handleVerify2FA = async () => {
    try {
      setIsLoading(true)
      setError('')

      if (!factor) throw new Error('No 2FA factor found')

      const { data: challenge } = await supabase.auth.mfa.challenge({
        factorId: factor.id,
      })

      const { error } = await supabase.auth.mfa.verify({
        factorId: factor.id,
        challengeId: challenge.id,
        code: totpCode,
      })

      if (error) throw error

      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message || 'Invalid 2FA code')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-6 sm:px-6">
      <div className="w-full max-w-md">
        <Card className="shadow-xl">
          <CardHeader className="text-center">
            <img src="/logo.png" className="h-14 w-14 mx-auto mb-2" />
            <CardTitle className="text-2xl">Welcome Back</CardTitle>
            <CardDescription>
              {needs2FA
                ? 'Enter your Google Authenticator code'
                : 'Sign in to your account'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">

            {error && (
              <div className="p-3 bg-red-100 text-red-600 rounded text-sm">
                {error}
              </div>
            )}

            {!needs2FA ? (
              <>
                <Input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <Input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <label className="flex gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={rememberBrowser}
                    onChange={(e) => setRememberBrowser(e.target.checked)}
                  />
                  Remember this browser
                </label>

                <Button onClick={handleLogin} className="w-full">
                  {isLoading ? 'Signing in...' : 'Sign In'}
                </Button>

                <div className="flex justify-between text-sm">
                  <Link href="/auth/forgot-password">Forgot password?</Link>

                  <Link href="/register">
                    Sign up
                  </Link>
                </div>
              </>
            ) : (
              <>
                <Input
                  placeholder="Enter 2FA code"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                />

                <Button onClick={handleVerify2FA} className="w-full">
                  {isLoading ? 'Verifying...' : 'Verify 2FA'}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}