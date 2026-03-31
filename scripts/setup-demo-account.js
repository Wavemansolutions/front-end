#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('[v0] Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupDemoAccount() {
  try {
    console.log('[v0] Setting up demo account...');

    // Create demo user via auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: 'admin@telecom.com',
      password: 'password123',
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: 'Admin User',
        company_name: 'TelecomHub',
      },
    });

    if (authError) {
      console.log('[v0] Auth error:', authError.message);
      // If user already exists, that's fine
      if (authError.message.includes('duplicate')) {
        console.log('[v0] Demo user already exists');
        // Get the existing user
        const { data: users } = await supabase.auth.admin.listUsers();
        const existingUser = users?.users?.find(u => u.email === 'admin@telecom.com');
        
        if (existingUser) {
          await setupProfileAndWallet(existingUser.id);
        }
        return;
      } else {
        throw authError;
      }
    }

    if (authData.user) {
      console.log('[v0] Demo user created:', authData.user.id);
      await setupProfileAndWallet(authData.user.id);
    }
  } catch (error) {
    console.error('[v0] Setup error:', error);
    process.exit(1);
  }
}

async function setupProfileAndWallet(userId) {
  try {
    // Create profile
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: userId,
          full_name: 'Admin User',
          company_name: 'TelecomHub',
          email: 'admin@telecom.com',
          phone: '+1-555-0100',
          avatar_url: null,
        },
        { onConflict: 'id' }
      );

    if (profileError) {
      console.log('[v0] Profile error (will retry):', profileError.message);
    } else {
      console.log('[v0] Profile created/updated');
    }

    // Create wallet
    const { error: walletError } = await supabase
      .from('wallets')
      .upsert(
        {
          user_id: userId,
          balance: 1000, // $1000 demo balance
          currency: 'USD',
        },
        { onConflict: 'user_id' }
      );

    if (walletError) {
      console.log('[v0] Wallet error:', walletError.message);
    } else {
      console.log('[v0] Wallet created');
    }

    console.log('[v0] Demo account setup complete!');
    console.log('[v0] Email: admin@telecom.com');
    console.log('[v0] Password: password123');
  } catch (error) {
    console.error('[v0] Wallet/Profile setup error:', error);
    process.exit(1);
  }
}

setupDemoAccount();
