import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function getEnv(name: string) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`)
  }
  return value
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const fullName = String(body.fullName || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')

    if (!fullName || !email || !password) {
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

    const supabaseUrl = getEnv('NEXT_PUBLIC_SUPABASE_URL')
    const anonKey = getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
    const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY')
    const siteUrl = getEnv('NEXT_PUBLIC_SITE_URL')

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    const signupClient = createClient(supabaseUrl, anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Check whether email already exists
    const { data: usersPage, error: listError } =
      await adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      })

    if (listError) {
      console.error('listUsers error:', listError)
      return NextResponse.json(
        { error: 'Could not validate email right now. Please try again.' },
        { status: 500 }
      )
    }

    const existingUser = usersPage.users.find(
      (user) => user.email?.toLowerCase() === email
    )

    if (existingUser) {
      return NextResponse.json(
        {
          error:
            'This email is already registered. Please log in or reset your password.',
        },
        { status: 409 }
      )
    }

    const { data, error } = await signupClient.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${siteUrl}/auth/confirm`,
        data: {
          full_name: fullName,
        },
      },
    })

    if (error) {
      console.error('signUp error:', error)
      return NextResponse.json(
        { error: error.message || 'Registration failed.' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        message:
          'Account created successfully. Please verify your email before logging in.',
        userId: data.user?.id ?? null,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('register route fatal error:', error)

    const message =
      error instanceof Error
        ? error.message
        : 'Something went wrong while creating your account.'

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}