import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    const fullName = String(body.fullName || '').trim()

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: 'Full name, email, and password are required.' },
        { status: 400 }
      )
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters.' },
        { status: 400 }
      )
    }

    const admin = createAdminClient()

    // Small-project approach. For very large user counts, replace with a more scalable lookup strategy.
    const { data: userPage, error: listError } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    })

    if (listError) {
      return NextResponse.json(
        { error: 'Could not validate email right now. Please try again.' },
        { status: 500 }
      )
    }

    const existingUser = userPage.users.find(
      (user) => user.email?.toLowerCase() === email
    )

    if (existingUser) {
      return NextResponse.json(
        {
          error:
            'This email is already registered. Please log in or use password reset.',
        },
        { status: 409 }
      )
    }

    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )

    const { data, error } = await anon.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/login`,
        data: {
          full_name: fullName,
        },
      },
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      userId: data.user?.id ?? null,
      message:
        'Registration successful. Please check your email to verify your account before logging in.',
    })
  } catch {
    return NextResponse.json(
      { error: 'Something went wrong while creating your account.' },
      { status: 500 }
    )
  }
}