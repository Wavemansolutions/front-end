// Monnify Configuration
// Load from environment variables (works on any platform)

export const monnifyConfig = {
  apiKey: process.env.MONNIFY_API_KEY,
  apiSecret: process.env.MONNIFY_API_SECRET,
  accountNumber: process.env.MONNIFY_ACCOUNT_NUMBER,
  contractCode: process.env.MONNIFY_CONTRACT_CODE,
  baseUrl: process.env.MONNIFY_BASE_URL || 'https://api.monnify.com',
};

// Validate configuration
export function validateMonnifyConfig() {
  const missingVars = [];
  
  if (!monnifyConfig.apiKey) missingVars.push('MONNIFY_API_KEY');
  if (!monnifyConfig.apiSecret) missingVars.push('MONNIFY_API_SECRET');
  if (!monnifyConfig.accountNumber) missingVars.push('MONNIFY_ACCOUNT_NUMBER');
  
  if (missingVars.length > 0) {
    throw new Error(
      `Missing Monnify configuration: ${missingVars.join(', ')}\n\n` +
      'Set these environment variables:\n' +
      '- MONNIFY_API_KEY\n' +
      '- MONNIFY_API_SECRET\n' +
      '- MONNIFY_ACCOUNT_NUMBER\n' +
      '- MONNIFY_CONTRACT_CODE (optional)\n' +
      '- MONNIFY_BASE_URL (optional, defaults to https://api.monnify.com)'
    );
  }
  
  return true;
}
