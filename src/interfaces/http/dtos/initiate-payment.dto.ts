import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsString, IsUUID, Length, Min } from 'class-validator';
import { PaymentMethod } from '../../../domain/payment/payment-method.enum';

export class InitiatePaymentDto {
  @ApiProperty({ example: 3452, description: 'Amount in smallest currency unit (e.g. cents)' })
  @IsInt()
  @Min(1)
  amount: number;

  @ApiProperty({ example: 'BRL', description: 'ISO 4217 currency code' })
  @IsString()
  @Length(3, 3)
  currency: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.PAYPAL })
  @IsEnum(PaymentMethod)
  method: PaymentMethod;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  product_id: string;
}
