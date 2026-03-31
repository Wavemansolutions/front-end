import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, name, companyName, phone } = body;

    // Validate input
    if (!email || !password || !name || !companyName || !phone) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // In a real application, you would:
    // 1. Validate email format
    // 2. Check if user already exists
    // 3. Hash password with bcrypt
    // 4. Save to database
    // 5. Send verification email

    // Mock registration - create new user
    const newUser = {
      id: Math.random().toString(36).substr(2, 9),
      email,
      name,
      companyName,
      phone,
    };

    // Return user data
    return NextResponse.json(newUser, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
