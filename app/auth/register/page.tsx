'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    companyName: '',
  })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName,
            company_name: formData.companyName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (authError) {
        setError(authError.message || 'Failed to create account')
        return
      }

      if (authData.user) {
        try {
          await supabase.from('profiles').upsert(
            {
              id: authData.user.id,
              full_name: formData.fullName,
              company_name: formData.companyName,
              email: formData.email,
              phone: '',
              avatar_url: null,
            },
            { onConflict: 'id' }
          )
        } catch (profileErr) {
          console.log('[register] profile update warning:', profileErr)
        }

        try {
          await supabase.from('wallets').insert([
            {
              user_id: authData.user.id,
              balance: 0,
              currency: 'NGN',
            },
          ])
        } catch (walletErr) {
          console.log('[register] wallet creation warning:', walletErr)
        }

        if (authData.session) {
          localStorage.setItem('telecom_token', authData.session.access_token)
          router.push('/dashboard')
        } else {
          router.push('/auth/sign-up-success')
        }
      }
    } catch (err) {
      console.log('[register] exception:', err)
      setError('Failed to create account. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-6 sm:px-6">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-2 px-5 sm:px-6">
          <div className="flex items-center justify-center mb-2">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>

          <CardTitle className="text-2xl sm:text-3xl text-center">Create Account</CardTitle>
          <CardDescription className="text-center text-sm sm:text-base">
            Join TelecomHub today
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
              <label className="text-sm font-medium">Full Name</label>
              <Input
                type="text"
                name="fullName"
                placeholder="John Doe"
                value={formData.fullName}
                onChange={handleChange}
                disabled={isLoading}
                className="h-11"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Company Name</label>
              <Input
                type="text"
                name="companyName"
                placeholder="Your Company"
                value={formData.companyName}
                onChange={handleChange}
                disabled={isLoading}
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              <Input
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                disabled={isLoading}
                className="h-11"
                required
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Password</label>
              <Input
                type="password"
                name="password"
                placeholder="Minimum 8 characters"
                value={formData.password}
                onChange={handleChange}
                disabled={isLoading}
                className="h-11"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>

            <Button type="submit" className="w-full h-11" disabled={isLoading}>
              {isLoading ? 'Creating Account...' : 'Sign Up'}
            </Button>

            <div className="text-center text-sm text-muted-foreground leading-6">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}