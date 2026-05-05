export const PAYMENT_GATEWAY_PORT = 'PAYMENT_GATEWAY_PORT';

export interface InitiatePaymentInput {
  amount: number;
  currency: string;
  method: string;
  productId: string;
}

export interface PaymentGatewayPort {
  initiatePayment(input: InitiatePaymentInput): Promise<{ externalTxId: string; status: string }>;
  getPaymentStatus(externalTxId: string): Promise<{ status: string }>;
}
