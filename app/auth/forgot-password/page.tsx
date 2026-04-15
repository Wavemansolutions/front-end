'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function ForgotPasswordPage() {
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    try {
      setIsLoading(true)
      setError('')
      setMessage('')

      const cleanEmail = email.trim().toLowerCase()

      if (!cleanEmail) {
        throw new Error('Enter your email address')
      }

      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (error) {
        throw error
      }

      setMessage('If this email exists, a password reset link has been sent.')
    } catch (err: any) {
      setError(err?.message || 'Failed to send password reset email.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-6 sm:px-6 overflow-y-auto">
      <div className="w-full max-w-md">
        <Card className="w-full shadow-xl">
          <CardHeader className="space-y-2 px-5 sm:px-6">
            <div className="flex items-center justify-center mb-2">
              <img
                src="/logo.png"
                alt="Minimal Topup Technologies"
                className="h-14 w-14 object-contain"
              />
            </div>

            <CardTitle className="text-center text-2xl sm:text-3xl">
              Forgot Password
            </CardTitle>
            <CardDescription className="text-center text-sm sm:text-base">
              Enter your email address and we will send you a reset link
            </CardDescription>
          </CardHeader>

          <CardContent className="px-5 sm:px-6 pb-6">
            <form onSubmit={handleReset} className="space-y-4">
              {error ? (
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm break-words">
                  {error}
                </div>
              ) : null}

              {message ? (
                <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-600 text-sm break-words">
                  {message}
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
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="h-12 text-base"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 text-base touch-manipulation"
              >
                {isLoading ? 'Sending reset link...' : 'Send Reset Link'}
              </Button>

              <div className="text-center text-sm text-muted-foreground">
                <Link href="/login" className="text-primary hover:underline">
                  Back to login
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}