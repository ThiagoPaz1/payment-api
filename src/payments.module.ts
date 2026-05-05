import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { PaymentOrmEntity } from './infrastructure/persistence/payment.orm-entity';
import { TypeOrmPaymentRepository } from './infrastructure/persistence/typeorm-payment.repository';
import { ExternalPaymentGateway } from './infrastructure/http/external-payment.gateway';
import { InitiatePaymentUseCase } from './application/use-cases/initiate-payment.use-case';
import { GetPaymentStatusUseCase } from './application/use-cases/get-payment-status.use-case';
import { PaymentController } from './interfaces/http/payment.controller';
import { PAYMENT_REPOSITORY_PORT } from './domain/payment/payment-repository.port';
import { PAYMENT_GATEWAY_PORT } from './domain/payment/payment-gateway.port';

@Module({
  imports: [TypeOrmModule.forFeature([PaymentOrmEntity])],
  controllers: [PaymentController],
  providers: [
    InitiatePaymentUseCase,
    GetPaymentStatusUseCase,
    {
      provide: PAYMENT_REPOSITORY_PORT,
      useClass: TypeOrmPaymentRepository,
    },
    {
      provide: PAYMENT_GATEWAY_PORT,
      useFactory: (config: ConfigService) =>
        new ExternalPaymentGateway(config.get<string>('PAYMENT_PROVIDER_URL')),
      inject: [ConfigService],
    },
  ],
})
export class PaymentsModule {}
