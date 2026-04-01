import { NextRequest, NextResponse } from 'next/server';

// Mock user database
const MOCK_USERS = [
  {
    id: '1',
    email: 'demo@example.com',
    password: 'changeme123', // In real app, hash this with bcrypt
    name: 'John Smith',
    companyName: 'Acme Corporation',
    phone: '+1-800-123-4567',
  },
  {
    id: '2',
    email: 'sample@example.com',
    password: 'changeme123',
    name: 'Jane Doe',
    companyName: 'Tech Solutions Inc',
    phone: '+1-800-987-6543',
  },
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // Find user in mock database
    const user = MOCK_USERS.find(u => u.email === email && u.password === password);

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;
    return NextResponse.json(userWithoutPassword);
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
