export interface MonnifyReserveAccountRequest {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  preferredBanks?: string[];
  getAllAvailableBanks?: boolean;
  incomingWebhookUrl?: string;
}

export interface MonnifyReserveAccountResponse {
  requestSuccessful: boolean;
  responseMessage: string;
  responseCode: string;
  responseBody?: {
    accountNumber: string;
    bankCode: string;
    bankName: string;
    accountName: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    allAvailableBanks?: Array<{
      bankCode: string;
      bankName: string;
      accountNumber: string;
      accountName: string;
    }>;
  };
}

export interface MonnifyTransaction {
  transactionReference: string;
  paymentMethod: string;
  amount: number;
  amountPaid: number;
  transactionDate: string;
  transactionStatus: string;
  description?: string;
}

export interface MonnifyWebhookPayload {
  eventType: string;
  eventData: {
    transactionReference: string;
    paymentReference: string;
    amountPaid: number;
    totalAmount: number;
    settlementAmount: number;
    transactionDate: string;
    transactionStatus: string;
    reservedAccountNumber: string;
    reservedAccountName: string;
    bankCode: string;
    bankName: string;
    paymentDescription: string;
    payerPhone?: string;
    payerEmail?: string;
    payerName?: string;
    incomingWebhookUrl: string;
  };
}

export interface WalletTransaction {
  id: string;
  user_id: string;
  amount: number;
  type: 'credit' | 'debit';
  status: 'completed' | 'pending' | 'failed';
  description: string;
  monnify_reference?: string;
  created_at: string;
}
