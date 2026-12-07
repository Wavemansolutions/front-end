import { requireApiMfa } from '@/lib/supabase/require-mfa'
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const mfaDenied = await requireApiMfa(request);
  if (mfaDenied) return mfaDenied;

  try {
    // Mock extensions data - in production, fetch from database
    const extensionsData = [
      {
        id: '1',
        number: '101',
        status: 'active',
        name: 'Main Office',
        lastActive: '2 min ago',
        calls: 1240,
        callDuration: '2450 mins',
      },
      {
        id: '2',
        number: '102',
        status: 'active',
        name: 'Sales Team',
        lastActive: '5 min ago',
        calls: 850,
        callDuration: '1650 mins',
      },
      {
        id: '3',
        number: '103',
        status: 'active',
        name: 'Support Team',
        lastActive: 'now',
        calls: 2150,
        callDuration: '5240 mins',
      },
      {
        id: '4',
        number: '104',
        status: 'inactive',
        name: 'Conference Room',
        lastActive: '1 hour ago',
        calls: 340,
        callDuration: '890 mins',
      },
    ];

    return NextResponse.json(extensionsData);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch extensions data' },
      { status: 500 }
    );
  }
}
