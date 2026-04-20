import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isValidPhone(phone: string) {
  return /^[0-9+\-\s()]{7,20}$/.test(phone)
}

function getEnv(name: string, fallbackNames: string[] = []) {
  const candidates = [name, ...fallbackNames]

  for (const candidate of candidates) {
    const value = process.env[candidate]
    if (value) return value
  }

  throw new Error(`Missing environment variable. Checked: ${candidates.join(', ')}`)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const firstName = String(body.firstName || '').trim()
    const lastName = String(body.lastName || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const phone = String(body.phone || '').trim()
    const dateOfBirth = String(body.dateOfBirth || '').trim()
    const password = String(body.password || '')
    const fullName = `${firstName} ${lastName}`.trim()

    if (!firstName || !lastName || !email || !phone || !dateOfBirth || !password) {
      return NextResponse.json(
        {
          error:
            'First name, last name, email, phone number, date of birth, and password are required.',
        },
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
    const anonKey = getEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', ['NEXT_PUBLIC_SUPABASE_ANON_KEY'])
    const serviceRoleKey = getEnv('SUPABASE_SECRET_KEY', ['SUPABASE_SERVICE_ROLE_KEY'])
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
          first_name: firstName,
          last_name: lastName,
          full_name: fullName,
          phone,
          date_of_birth: dateOfBirth,
        },
      },
    })

    if (error) {
      return NextResponse.json(
        { error: error.message || 'Registration failed.' },
        { status: 400 }
      )
    }

    const userId = data.user?.id

    if (userId) {
      await adminClient.from('profiles').upsert({
        id: userId,
        first_name: firstName,
        last_name: lastName,
        full_name: fullName,
        phone,
        email,
        date_of_birth: dateOfBirth,
        identity_verification_status: 'unverified',
        email_verified: false,
      })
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