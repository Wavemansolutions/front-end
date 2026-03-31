import { MonnifyReserveAccountRequest, MonnifyReserveAccountResponse } from './types';

const MONNIFY_API_URL = 'https://api.monnify.com/api/v1';

// This function should ONLY be called from backend API routes
export function getMonnifyConfig() {
  const apiKey = process.env.MONNIFY_API_KEY;
  const apiSecret = process.env.MONNIFY_API_SECRET;
  const accountNumber = process.env.MONNIFY_ACCOUNT_NUMBER;
  const baseUrl = process.env.MONNIFY_BASE_URL || MONNIFY_API_URL;

  if (!apiKey || !apiSecret || !accountNumber) {
    throw new Error(
      'Missing Monnify configuration: MONNIFY_API_KEY, MONNIFY_API_SECRET, MONNIFY_ACCOUNT_NUMBER'
    );
  }

  return { apiKey, apiSecret, accountNumber, baseUrl };
}

export class MonnifyClient {
  private apiKey: string;
  private apiSecret: string;
  private accountNumber: string;
  private baseUrl: string;

  constructor(apiKey: string, apiSecret: string, accountNumber: string, baseUrl: string) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.accountNumber = accountNumber;
    this.baseUrl = baseUrl;
  }

  private getAuthHeader(): string {
    const credentials = `${this.apiKey}:${this.apiSecret}`;
    return 'Basic ' + Buffer.from(credentials).toString('base64');
  }

  async reserveAccount(email: string, firstName: string, lastName: string): Promise<MonnifyReserveAccountResponse> {
    try {
      const payload: MonnifyReserveAccountRequest = {
        accountReference: `${email}-${Date.now()}`,
        accountName: `${firstName} ${lastName}`,
        currencyCode: 'NGN',
        contractCode: process.env.MONNIFY_CONTRACT_CODE || '',
        customerEmail: email,
        customerName: `${firstName} ${lastName}`,
        getAllAvailableBanks: false,
        preferredBanks: [],
      };

      const response = await fetch(`${this.baseUrl}/bank-transfer/reserved-accounts`, {
        method: 'POST',
        headers: {
          'Authorization': this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to reserve account');
      }

      return data.responseBody;
    } catch (error) {
      throw new Error(`Monnify reserve account error: ${(error as Error).message}`);
    }
  }

  async getTransactions(
    accountNumber: string,
    pageNo: number = 1,
    pageSize: number = 10
  ): Promise<any> {
    try {
      const response = await fetch(
        `${this.baseUrl}/bank-transfer/reserved-accounts/transactions?accountNumber=${accountNumber}&pageNo=${pageNo}&pageSize=${pageSize}`,
        {
          method: 'GET',
          headers: {
            'Authorization': this.getAuthHeader(),
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get transactions');
      }

      return data.responseBody;
    } catch (error) {
      throw new Error(`Monnify transactions error: ${(error as Error).message}`);
    }
  }
}
