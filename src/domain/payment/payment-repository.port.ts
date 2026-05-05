import { Payment } from './payment.entity';

export const PAYMENT_REPOSITORY_PORT = 'PAYMENT_REPOSITORY_PORT';

export interface PaymentRepositoryPort {
  save(payment: Payment): Promise<Payment>;
  findById(id: string): Promise<Payment | null>;
}
