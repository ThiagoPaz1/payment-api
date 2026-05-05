import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Payment } from '../../domain/payment/payment.entity';
import { PaymentMethod } from '../../domain/payment/payment-method.enum';
import { PaymentStatus } from '../../domain/payment/payment-status.enum';
import { PAYMENT_REPOSITORY_PORT, PaymentRepositoryPort } from '../../domain/payment/payment-repository.port';
import { PAYMENT_GATEWAY_PORT, PaymentGatewayPort } from '../../domain/payment/payment-gateway.port';

export interface InitiatePaymentCommand {
  amount: number;
  currency: string;
  method: PaymentMethod;
  productId: string;
}

@Injectable()
export class InitiatePaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY_PORT) private readonly repository: PaymentRepositoryPort,
    @Inject(PAYMENT_GATEWAY_PORT) private readonly gateway: PaymentGatewayPort,
  ) {}

  async execute(command: InitiatePaymentCommand): Promise<Payment> {
    const gatewayResult = await this.gateway.initiatePayment({
      amount: command.amount,
      currency: command.currency,
      method: command.method,
      productId: command.productId,
    });

    const now = new Date();
    const payment = new Payment();
    payment.id = randomUUID();
    payment.externalTxId = gatewayResult.externalTxId;
    payment.amount = command.amount;
    payment.currency = command.currency;
    payment.method = command.method;
    payment.productId = command.productId;
    payment.status = this.mapStatus(gatewayResult.status);
    payment.createdAt = now;
    payment.updatedAt = now;

    return this.repository.save(payment);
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
