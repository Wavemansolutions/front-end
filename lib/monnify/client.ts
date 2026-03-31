import { MonnifyReserveAccountRequest, MonnifyReserveAccountResponse } from './types';

// NOTE: This is a shared utility file for types and constants only
// NEVER add credentials or sensitive data here
// All credential-based operations are in backend-only routes (/app/api/*)

const MONNIFY_API_URL = 'https://api.monnify.com/api/v1';

// Export constants that can be used in backend API routes
export { MONNIFY_API_URL };
export type { MonnifyReserveAccountRequest, MonnifyReserveAccountResponse };
