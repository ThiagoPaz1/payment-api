import { Inject, Injectable } from '@nestjs/common';
import { Payment } from '../../domain/payment/payment.entity';
import { PaymentStatus } from '../../domain/payment/payment-status.enum';
import { PAYMENT_REPOSITORY_PORT, PaymentRepositoryPort } from '../../domain/payment/payment-repository.port';
import { PAYMENT_GATEWAY_PORT, PaymentGatewayPort } from '../../domain/payment/payment-gateway.port';
import { PaymentNotFoundError } from '../../domain/payment/errors/payment-not-found.error';

@Injectable()
export class GetPaymentStatusUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY_PORT) private readonly repository: PaymentRepositoryPort,
    @Inject(PAYMENT_GATEWAY_PORT) private readonly gateway: PaymentGatewayPort,
  ) {}

  async execute(paymentId: string): Promise<Payment> {
    const payment = await this.repository.findById(paymentId);
    if (!payment) {
      throw new PaymentNotFoundError(paymentId);
    }

    // Only poll the external provider while the payment is still pending
    if (payment.status === PaymentStatus.PENDING) {
      const gatewayResult = await this.gateway.getPaymentStatus(payment.externalTxId);
      payment.status = this.mapStatus(gatewayResult.status);
      payment.updatedAt = new Date();
      return this.repository.save(payment);
    }

    return payment;
  }

  private mapStatus(externalStatus: string): PaymentStatus {
    const map: Record<string, PaymentStatus> = {
      pending: PaymentStatus.PENDING,
      completed: PaymentStatus.COMPLETED,
      failed: PaymentStatus.FAILED,
    };
    return map[externalStatus] ?? PaymentStatus.PENDING;
  }
}
