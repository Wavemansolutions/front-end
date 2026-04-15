'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function ResetPasswordPage() {
  const router = useRouter()
  const supabase = createClient()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [ready, setReady] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const init = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session) {
        setReady(true)
        return
      }

      setReady(true)
    }

    void init()
  }, [supabase])

  const handleUpdatePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    try {
      setIsLoading(true)
      setError('')
      setMessage('')

      if (!password || !confirmPassword) {
        throw new Error('Enter your new password and confirm it.')
      }

      if (password !== confirmPassword) {
        throw new Error('Passwords do not match.')
      }

      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.')
      }

      const { error } = await supabase.auth.updateUser({
        password,
      })

      if (error) {
        throw error
      }

      setMessage('Password updated successfully. Redirecting to login...')
      setTimeout(() => {
        router.replace('/login')
      }, 1500)
    } catch (err: any) {
      setError(err?.message || 'Failed to update password.')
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
              Reset Password
            </CardTitle>
            <CardDescription className="text-center text-sm sm:text-base">
              Enter your new password below
            </CardDescription>
          </CardHeader>

          <CardContent className="px-5 sm:px-6 pb-6">
            {!ready ? (
              <div className="text-sm text-muted-foreground text-center">
                Preparing reset session...
              </div>
            ) : (
              <form onSubmit={handleUpdatePassword} className="space-y-4">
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
                  <label htmlFor="password" className="text-sm font-medium">
                    New Password
                  </label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    className="h-12 text-base"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="confirmPassword" className="text-sm font-medium">
                    Confirm New Password
                  </label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading}
                    className="h-12 text-base"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 text-base touch-manipulation"
                >
                  {isLoading ? 'Updating password...' : 'Update Password'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}