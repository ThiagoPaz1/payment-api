import { ApiProperty } from '@nestjs/swagger';
import { PaymentMethod } from '../../../domain/payment/payment-method.enum';
import { PaymentStatus } from '../../../domain/payment/payment-status.enum';
import { Payment } from '../../../domain/payment/payment.entity';

export class PaymentResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  payment_id: string;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.PENDING })
  status: PaymentStatus;

  @ApiProperty({ example: 3452 })
  amount: number;

  @ApiProperty({ example: 'BRL' })
  currency: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.PAYPAL })
  method: PaymentMethod;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  product_id: string;

  static fromDomain(payment: Payment): PaymentResponseDto {
    const dto = new PaymentResponseDto();
    dto.payment_id = payment.id;
    dto.status = payment.status;
    dto.amount = payment.amount;
    dto.currency = payment.currency;
    dto.method = payment.method;
    dto.product_id = payment.productId;
    return dto;
  }
}
