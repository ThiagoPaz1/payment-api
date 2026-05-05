import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { InitiatePaymentUseCase } from '../../application/use-cases/initiate-payment.use-case';
import { GetPaymentStatusUseCase } from '../../application/use-cases/get-payment-status.use-case';
import { PaymentNotFoundError } from '../../domain/payment/errors/payment-not-found.error';
import { InitiatePaymentDto } from './dtos/initiate-payment.dto';
import { PaymentResponseDto } from './dtos/payment-response.dto';

@ApiTags('payments')
@Controller('payments')
export class PaymentController {
  constructor(
    private readonly initiatePaymentUseCase: InitiatePaymentUseCase,
    private readonly getPaymentStatusUseCase: GetPaymentStatusUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Initiate a new payment' })
  @ApiCreatedResponse({ type: PaymentResponseDto, description: 'Payment created and sent to provider' })
  async initiate(@Body() dto: InitiatePaymentDto): Promise<PaymentResponseDto> {
    const payment = await this.initiatePaymentUseCase.execute({
      amount: dto.amount,
      currency: dto.currency,
      method: dto.method,
      productId: dto.product_id,
    });
    return PaymentResponseDto.fromDomain(payment);
  }

  @Get(':paymentId')
  @ApiOperation({ summary: 'Get current payment status' })
  @ApiOkResponse({ type: PaymentResponseDto })
  @ApiNotFoundResponse({ description: 'Payment not found' })
  async getStatus(
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
  ): Promise<PaymentResponseDto> {
    try {
      const payment = await this.getPaymentStatusUseCase.execute(paymentId);
      return PaymentResponseDto.fromDomain(payment);
    } catch (error) {
      if (error instanceof PaymentNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }
}
