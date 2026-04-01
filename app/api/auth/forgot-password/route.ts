import { NextRequest, NextResponse } from 'next/server'

// Mock database of users
const mockUsers = [
  { id: '1', email: 'demo@example.com', name: 'Demo User' },
  { id: '2', email: 'sample@example.com', name: 'Sample User' },
]

// Mock reset tokens (in production, store in database with expiry)
const resetTokens = new Map<string, { email: string; expiresAt: number }>()

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = mockUsers.find((u) => u.email === email)
    if (!user) {
      // For security, don't reveal if email exists
      return NextResponse.json(
        { message: 'If an account exists with this email, a reset link has been sent.' },
        { status: 200 }
      )
    }

    // Generate mock reset token
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
    const expiresAt = Date.now() + 3600000 // 1 hour

    resetTokens.set(token, { email, expiresAt })

    // In production, send actual email with reset link
    console.log(`[Mock] Password reset link: /auth/reset-password?token=${token}`)

    return NextResponse.json(
      { message: 'Password reset link sent to your email' },
      { status: 200 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
