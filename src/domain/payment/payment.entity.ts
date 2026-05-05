import { PaymentMethod } from './payment-method.enum';
import { PaymentStatus } from './payment-status.enum';

export class Payment {
  id: string;
  externalTxId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  productId: string;
  status: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}
