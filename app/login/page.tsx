'use client'

import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getMfaStatus } from '@/lib/supabase/mfa'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Phase = 'checking' | 'password' | 'custom' | 'native' | 'blocked' | 'redirecting'

export default function LoginPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [factorId, setFactorId] = useState('')
  const [phase, setPhase] = useState<Phase>('checking')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const challenge = phase === 'custom' || phase === 'native'
  const validCode = /^[0-9]{6}$/.test(code)

  const resume = useCallback(async () => {
    setPhase('checking')
    setCode('')
    setFactorId('')
    try {
      const { data: { session }, error } = await supabase.auth.getSession()
      if (error) throw error
      if (!session) { setPhase('password'); return }
      const status = await getMfaStatus(supabase)
      if (status.allowed) {
        setPhase('redirecting')
        router.replace(new URLSearchParams(window.location.search).get('next') === 'verify-identity' ? '/verify-identity' : '/dashboard')
        return
      }
      if (status.custom_required) { setPhase('custom'); return }
      if (status.native_required) {
        const { data, error } = await supabase.auth.mfa.listFactors()
        if (error) throw error
        const factor = data?.totp?.find(f => f.status === 'verified')
        if (!factor) throw new Error('No verified authenticator found. Contact support.')
        setFactorId(factor.id)
        setPhase('native')
        return
      }
      throw new Error('Session could not be verified. Sign out and sign in again.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to check authentication. Please retry.')
      setPhase('blocked')
    }
  }, [router, supabase])

  useEffect(() => {
    const check = () => { if (!inFlight.current) void resume() }
    check()
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) check() }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [resume])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current || (phase !== 'password' && !challenge) || (challenge && !validCode)) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      if (phase === 'password') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        setPassword('')
      } else if (phase === 'custom') {
        const { data: { session }, error } = await supabase.auth.getSession()
        if (error || !session) throw new Error('Your session expired. Sign in again.')
        const base = process.env.NEXT_PUBLIC_BACKEND_URL
        if (!base) throw new Error('Authentication service is not configured. Contact support.')
        const response = await fetch(`${base.replace(/\/$/, '')}/api/2fa/verify`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ token: code }), cache: 'no-store',
        })
        if (!response.ok) throw new Error(response.status === 429 ? 'Too many attempts. Wait one minute and retry.' : response.status >= 500 ? 'Verification service unavailable. Please retry.' : 'Verification failed. Check your authenticator code.')
      } else {
        if (!factorId) throw new Error('Authenticator unavailable. Sign in again.')
        const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code })
        if (error) throw error
      }
      await resume()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed. Please retry.')
      if (challenge) setCode('')
    } finally { inFlight.current = false; setBusy(false) }
  }

  async function signOut() {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
      setCode(''); setFactorId(''); setError(''); setPhase('password')
    } catch { setError('Unable to sign out. Please retry.') }
    finally { inFlight.current = false; setBusy(false) }
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-6">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <img src="/logo.png" alt="Mtopup" className="h-14 w-14 mx-auto mb-2" />
          <CardTitle className="text-2xl">Welcome Back</CardTitle>
          <CardDescription>{challenge ? 'Enter your Google Authenticator code' : 'Sign in to your account'}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          {(phase === 'checking' || phase === 'redirecting') && <p role="status">Checking your secure session…</p>}
          {phase === 'blocked' && <><Button type="button" className="w-full" onClick={() => { setError(''); void resume() }}>Retry session check</Button><Button type="button" variant="outline" className="w-full" disabled={busy} onClick={signOut}>Sign out</Button></>}
          {(phase === 'password' || challenge) && <form onSubmit={submit} className="space-y-4">
            {challenge ? <>
              <label htmlFor="totp-code" className="block text-sm font-medium">6-digit authenticator code</label>
              <input id="totp-code" name="totp-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required autoFocus value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} placeholder="000000" className="block w-full h-14 rounded-md border-2 border-gray-500 bg-white text-black text-center text-2xl tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-blue-500" aria-describedby="totp-help" />
              <p id="totp-help" className="text-sm text-muted-foreground">Open your authenticator app and enter the current six-digit code.</p>
              <Button type="submit" disabled={busy || !validCode} className="w-full">{busy ? 'Verifying…' : 'Verify 2FA'}</Button>
              <Button type="button" variant="outline" disabled={busy} onClick={signOut} className="w-full">Sign out and use another account</Button>
            </> : <>
              <label htmlFor="email" className="block text-sm font-medium">Email</label>
              <Input id="email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
              <label htmlFor="password" className="block text-sm font-medium">Password</label>
              <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
              <Button type="submit" disabled={busy} className="w-full">{busy ? 'Signing in…' : 'Sign In'}</Button>
              <div className="flex justify-between text-sm"><Link href="/auth/forgot-password">Forgot password?</Link><Link href="/register">Sign up</Link></div>
            </>}
          </form>}
        </CardContent>
      </Card>
    </main>
  )
}
