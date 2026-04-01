import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isValidPhone(phone: string) {
  return /^[0-9+\-\s()]{7,20}$/.test(phone)
}

function getEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable: ${name}`)
  return value
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const fullName = String(body.fullName || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const phone = String(body.phone || '').trim()
    const password = String(body.password || '')

    if (!fullName || !email || !phone || !password) {
      return NextResponse.json(
        { error: 'Full name, email, phone number, and password are required.' },
        { status: 400 }
      )
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      )
    }

    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { error: 'Please enter a valid phone number.' },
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
          phone,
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

    const userId = data.user?.id

    if (userId) {
      const { error: profileError } = await adminClient.from('profiles').upsert({
        id: userId,
        full_name: fullName,
        phone,
        email,
        identity_verification_status: 'unverified',
        email_verified: false,
      })

      if (profileError) {
        console.error('profile upsert error:', profileError)
      }
    }

    return NextResponse.json(
      {
        success: true,
        message:
          'Account created successfully. Please verify your email before logging in.',
        userId: userId ?? null,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('register route fatal error:', error)

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Something went wrong while creating your account.',
      },
      { status: 500 }
    )
  }
}