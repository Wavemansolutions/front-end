import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

type AdvertSlide = {
  id: number
  badge: string
  title: string
  description: string
  href: string
  cta: string
  gradient: string
  imageUrl?: string
}

const DEFAULT_ADVERTS: AdvertSlide[] = [
  {
    id: 1,
    badge: 'Hot Offer',
    title: 'Buy Airtime & Get Fast Delivery',
    description:
      'Recharge all major networks in seconds with secure wallet payment and instant processing.',
    href: '/dashboard/airtime',
    cta: 'Buy Airtime',
    gradient: 'from-blue-700 via-cyan-600 to-sky-500',
    imageUrl: '',
  },
  {
    id: 2,
    badge: 'Popular Data',
    title: 'Affordable Data Bundles for Every Network',
    description:
      'Browse MTN, Airtel, Glo, and 9mobile plans with smooth checkout and quick activation.',
    href: '/dashboard/data',
    cta: 'Buy Data',
    gradient: 'from-emerald-700 via-green-600 to-lime-500',
    imageUrl: '',
  },
  {
    id: 3,
    badge: 'TV & Utility',
    title: 'Pay Cable and Electricity with Ease',
    description: 'Renew subscriptions and settle bills from one dashboard without stress.',
    href: '/dashboard/cable',
    cta: 'Pay Bills',
    gradient: 'from-violet-700 via-fuchsia-600 to-pink-500',
    imageUrl: '',
  },
  {
    id: 4,
    badge: 'Giftcards',
    title: 'Trade Giftcards at Great Rates',
    description:
      'Select your country and card type, then enjoy a clean and simple giftcard experience.',
    href: '/dashboard/giftcard',
    cta: 'Open Giftcards',
    gradient: 'from-orange-600 via-amber-500 to-yellow-400',
    imageUrl: '',
  },
]

function normalizeSlides(input: unknown): AdvertSlide[] {
  if (!Array.isArray(input)) return DEFAULT_ADVERTS

  const gradients = [
    'from-blue-700 via-cyan-600 to-sky-500',
    'from-emerald-700 via-green-600 to-lime-500',
    'from-violet-700 via-fuchsia-600 to-pink-500',
    'from-orange-600 via-amber-500 to-yellow-400',
  ]

  const cleaned = input.slice(0, 4).map((item: any, index) => ({
    id: Number(item?.id) || index + 1,
    badge: String(item?.badge || `Advert ${index + 1}`),
    title: String(item?.title || `Promo ${index + 1}`),
    description: String(item?.description || ''),
    href: String(item?.href || '/dashboard'),
    cta: String(item?.cta || 'Open'),
    gradient: String(item?.gradient || gradients[index] || gradients[0]),
    imageUrl: String(item?.imageUrl || ''),
  }))

  while (cleaned.length < 4) {
    const index = cleaned.length
    cleaned.push({
      ...DEFAULT_ADVERTS[index],
      id: index + 1,
    })
  }

  return cleaned
}

async function isAllowedAdmin(token: string) {
  const supabase = createAdminClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token)

  if (userError || !user) {
    return { ok: false, error: 'Invalid token', status: 401 }
  }

  const { data: adminRow, error: adminError } = await supabase
    .from('admin_users')
    .select('role,is_active')
    .eq('user_id', user.id)
    .maybeSingle()

  if (adminError) {
    return { ok: false, error: adminError.message, status: 500 }
  }

  if (!adminRow || adminRow.is_active === false) {
    return { ok: false, error: 'You are not allowed to manage dashboard adverts', status: 403 }
  }

  const allowedRoles = ['admin', 'super_admin', 'super-admin', 'lower-admin']
  if (!allowedRoles.includes(String(adminRow.role || '').toLowerCase())) {
    return { ok: false, error: 'You are not allowed to manage dashboard adverts', status: 403 }
  }

  return { ok: true, userId: user.id }
}

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from('admin_settings')
      .select('key, value, updated_at')
      .eq('key', 'dashboard_adverts')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) {
      return NextResponse.json(
        {
          success: true,
          slides: DEFAULT_ADVERTS,
        },
        { status: 200 }
      )
    }

    const slides = normalizeSlides((data as any)?.value?.slides)

    return NextResponse.json({
      success: true,
      slides,
      updated_at: (data as any)?.updated_at || null,
    })
  } catch (error) {
    return NextResponse.json({
      success: true,
      slides: DEFAULT_ADVERTS,
      error: error instanceof Error ? error.message : 'Failed to load adverts',
    })
  }
}

export async function POST(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null

    if (!token) {
      return NextResponse.json({ error: 'Missing authorization token' }, { status: 401 })
    }

    const permission = await isAllowedAdmin(token)
    if (!permission.ok) {
      return NextResponse.json({ error: permission.error }, { status: permission.status })
    }

    const body = await request.json()
    const slides = normalizeSlides(body?.slides)

    const supabase = createAdminClient()

    const payload = {
      key: 'dashboard_adverts',
      value: { slides },
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from('admin_settings')
      .upsert(payload, { onConflict: 'key' })
      .select('key, value, updated_at')
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Dashboard adverts saved successfully',
      slides: normalizeSlides((data as any)?.value?.slides),
      updated_at: (data as any)?.updated_at || null,
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to save dashboard adverts',
      },
      { status: 500 }
    )
  }
}