import { Injectable } from '@nestjs/common';
import { InitiatePaymentInput, PaymentGatewayPort } from '../../domain/payment/payment-gateway.port';

const METHOD_MAP: Record<string, string> = {
  PAYPAL: 'pay-pal',
  CREDIT_CARD: 'credit-card',
  DEBIT_CARD: 'debit-card',
  PIX: 'pix',
};

@Injectable()
export class ExternalPaymentGateway implements PaymentGatewayPort {
  constructor(private readonly baseUrl: string) {}

  async initiatePayment(input: InitiatePaymentInput): Promise<{ externalTxId: string; status: string }> {
    const response = await fetch(`${this.baseUrl}/init-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        money: { amount: input.amount, currency: input.currency },
        payment_method: METHOD_MAP[input.method] ?? input.method.toLowerCase(),
        product_id: input.productId,
      }),
    });

    if (!response.ok) {
      throw new Error(`External provider error on initiate: ${response.status}`);
    }

    const data = await response.json();
    return { externalTxId: data.transaction_id, status: data.status };
  }

  async getPaymentStatus(externalTxId: string): Promise<{ status: string }> {
    const response = await fetch(`${this.baseUrl}/payment-status/${externalTxId}`);

    if (!response.ok) {
      throw new Error(`External provider error on status check: ${response.status}`);
    }

    const data = await response.json();
    return { status: data.status };
  }
}
