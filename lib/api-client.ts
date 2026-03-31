// API client for making requests to backend

export async function fetchDashboardData() {
  try {
    const [walletRes, extensionsRes, smsRes, transactionsRes] = await Promise.all([
      fetch('/api/dashboard/wallet'),
      fetch('/api/dashboard/extensions'),
      fetch('/api/dashboard/sms'),
      fetch('/api/dashboard/transactions'),
    ]);

    if (!walletRes.ok || !extensionsRes.ok || !smsRes.ok || !transactionsRes.ok) {
      throw new Error('Failed to fetch dashboard data');
    }

    const [wallet, extensions, sms, transactions] = await Promise.all([
      walletRes.json(),
      extensionsRes.json(),
      smsRes.json(),
      transactionsRes.json(),
    ]);

    return { wallet, extensions, sms, transactions };
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    throw error;
  }
}

export async function updateWallet(amount: number, type: 'add' | 'withdraw') {
  try {
    const response = await fetch('/api/dashboard/wallet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, type }),
    });

    if (!response.ok) {
      throw new Error('Failed to update wallet');
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating wallet:', error);
    throw error;
  }
}

export async function purchaseSMS(amount: number) {
  try {
    const response = await fetch('/api/dashboard/sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });

    if (!response.ok) {
      throw new Error('Failed to purchase SMS');
    }

    return await response.json();
  } catch (error) {
    console.error('Error purchasing SMS:', error);
    throw error;
  }
}
