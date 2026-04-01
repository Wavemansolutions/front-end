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
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName,
            company_name: formData.companyName,
          },
          emailRedirectTo: `${siteUrl}/auth/callback`,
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
              email: formData.email.trim(),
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
            <img
              src="/logo.png"
              alt="Minimal Topup Technologies"
              className="h-14 w-14 object-contain"
            />
          </div>
          <CardTitle className="text-center text-2xl sm:text-3xl">Create Account</CardTitle>
          <CardDescription className="text-center text-sm sm:text-base">
            Professional bill payment registration for Minimal Topup Technologies
          </CardDescription>
        </CardHeader>
        <CardContent className="px-5 sm:px-6 pb-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm break-words">{error}</div> : null}

            <div className="space-y-2">
              <label htmlFor="fullName" className="text-sm font-medium">Full name</label>
              <Input id="fullName" name="fullName" placeholder="Your full name" value={formData.fullName} onChange={handleChange} disabled={isLoading} className="h-12 text-base" required />
            </div>

            <div className="space-y-2">
              <label htmlFor="companyName" className="text-sm font-medium">Business name</label>
              <Input id="companyName" name="companyName" placeholder="Business or brand name" value={formData.companyName} onChange={handleChange} disabled={isLoading} className="h-12 text-base" />
            </div>

            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <Input id="email" name="email" type="email" placeholder="name@company.com" value={formData.email} onChange={handleChange} disabled={isLoading} className="h-12 text-base" required />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">Password</label>
              <Input id="password" name="password" type="password" placeholder="Create a secure password" value={formData.password} onChange={handleChange} disabled={isLoading} className="h-12 text-base" minLength={8} required />
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-12 text-base touch-manipulation">
              {isLoading ? 'Creating account...' : 'Create account'}
            </Button>

            <p className="text-sm text-muted-foreground text-center">
              Already have an account? <Link href="/login" className="text-primary hover:underline">Sign in</Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
