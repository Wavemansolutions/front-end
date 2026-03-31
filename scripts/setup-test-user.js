#!/usr/bin/env node

/**
 * Script to create a test user in Supabase for development
 * Run with: node scripts/setup-test-user.js
 * 
 * This creates the demo account: admin@telecom.com / password123
 */

const https = require('https');

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('[v0] Missing Supabase environment variables');
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

async function makeRequest(method, path, body, key) {
  return new Promise((resolve, reject) => {
    const url = new URL(SUPABASE_URL + path);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        'apikey': key,
        'Authorization': `Bearer ${key}`,
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function setupTestUser() {
  console.log('[v0] Setting up test user...');
  
  const testEmail = 'admin@telecom.com';
  const testPassword = 'password123';
  const testName = 'Admin User';
  const testCompany = 'TelecomHub Admin';

  try {
    // 1. Create auth user using Supabase admin API
    console.log('[v0] Creating auth user...');
    const authResponse = await makeRequest(
      'POST',
      '/auth/v1/admin/users',
      {
        email: testEmail,
        password: testPassword,
        email_confirm: true,
        user_metadata: {
          full_name: testName,
          company_name: testCompany,
        },
      },
      SUPABASE_SERVICE_ROLE_KEY
    );

    if (authResponse.status !== 201) {
      console.error('[v0] Auth creation failed:', authResponse.status, authResponse.body);
      if (authResponse.body.message && authResponse.body.message.includes('already exists')) {
        console.log('[v0] User already exists, skipping creation');
      } else {
        process.exit(1);
      }
      return;
    }

    const userId = authResponse.body.id;
    console.log('[v0] Auth user created:', userId);

    // 2. Create profile in database
    console.log('[v0] Creating user profile...');
    const profileResponse = await makeRequest(
      'POST',
      '/rest/v1/profiles',
      {
        id: userId,
        email: testEmail,
        full_name: testName,
        company_name: testCompany,
        phone: '+1-555-0100',
        avatar_url: null,
      },
      SUPABASE_SERVICE_ROLE_KEY
    );

    if (profileResponse.status !== 201) {
      console.error('[v0] Profile creation failed:', profileResponse.status, profileResponse.body);
      if (profileResponse.body.message && profileResponse.body.message.includes('already exists')) {
        console.log('[v0] Profile already exists');
      } else {
        process.exit(1);
      }
      return;
    }

    console.log('[v0] Profile created successfully');

    // 3. Create wallet for the user
    console.log('[v0] Creating user wallet...');
    const walletResponse = await makeRequest(
      'POST',
      '/rest/v1/wallets',
      {
        user_id: userId,
        balance: 10000,
        currency: 'USD',
      },
      SUPABASE_SERVICE_ROLE_KEY
    );

    if (walletResponse.status !== 201) {
      console.error('[v0] Wallet creation failed:', walletResponse.status, walletResponse.body);
    } else {
      console.log('[v0] Wallet created successfully');
    }

    console.log('[v0] ✅ Test user setup complete!');
    console.log('[v0] Email: ' + testEmail);
    console.log('[v0] Password: ' + testPassword);
    console.log('[v0] User ID: ' + userId);

  } catch (error) {
    console.error('[v0] Setup failed:', error.message);
    process.exit(1);
  }
}

setupTestUser();
