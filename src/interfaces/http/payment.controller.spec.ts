import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { InitiatePaymentUseCase } from '../../application/use-cases/initiate-payment.use-case';
import { GetPaymentStatusUseCase } from '../../application/use-cases/get-payment-status.use-case';
import { Payment } from '../../domain/payment/payment.entity';
import { PaymentMethod } from '../../domain/payment/payment-method.enum';
import { PaymentStatus } from '../../domain/payment/payment-status.enum';
import { PaymentNotFoundError } from '../../domain/payment/errors/payment-not-found.error';

const makePayment = (): Payment => {
  const p = new Payment();
  p.id = 'pay-uuid';
  p.externalTxId = 'ext-123';
  p.amount = 3452;
  p.currency = 'BRL';
  p.method = PaymentMethod.PAYPAL;
  p.productId = 'prod-uuid';
  p.status = PaymentStatus.PENDING;
  p.createdAt = new Date();
  p.updatedAt = new Date();
  return p;
};

describe('PaymentController', () => {
  let controller: PaymentController;
  let mockInitiate: jest.Mocked<Pick<InitiatePaymentUseCase, 'execute'>>;
  let mockGetStatus: jest.Mocked<Pick<GetPaymentStatusUseCase, 'execute'>>;

  beforeEach(async () => {
    mockInitiate = { execute: jest.fn() };
    mockGetStatus = { execute: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentController],
      providers: [
        { provide: InitiatePaymentUseCase, useValue: mockInitiate },
        { provide: GetPaymentStatusUseCase, useValue: mockGetStatus },
      ],
    }).compile();

    controller = module.get<PaymentController>(PaymentController);
  });

  describe('initiate', () => {
    it('returns a PaymentResponseDto mapped from the domain entity', async () => {
      mockInitiate.execute.mockResolvedValue(makePayment());

      const result = await controller.initiate({
        amount: 3452,
        currency: 'BRL',
        method: PaymentMethod.PAYPAL,
        product_id: 'prod-uuid',
      });

      expect(mockInitiate.execute).toHaveBeenCalledWith({
        amount: 3452,
        currency: 'BRL',
        method: PaymentMethod.PAYPAL,
        productId: 'prod-uuid',
      });
      expect(result.payment_id).toBe('pay-uuid');
      expect(result.status).toBe(PaymentStatus.PENDING);
      expect(result.amount).toBe(3452);
    });
  });

  describe('getStatus', () => {
    it('returns a PaymentResponseDto for an existing payment', async () => {
      const completed = makePayment();
      completed.status = PaymentStatus.COMPLETED;
      mockGetStatus.execute.mockResolvedValue(completed);

      const result = await controller.getStatus('pay-uuid');

      expect(mockGetStatus.execute).toHaveBeenCalledWith('pay-uuid');
      expect(result.status).toBe(PaymentStatus.COMPLETED);
    });

    it('throws NotFoundException when use case throws PaymentNotFoundError', async () => {
      mockGetStatus.execute.mockRejectedValue(new PaymentNotFoundError('missing-id'));

      await expect(controller.getStatus('missing-id')).rejects.toThrow(NotFoundException);
    });

    it('re-throws unexpected errors without wrapping', async () => {
      mockGetStatus.execute.mockRejectedValue(new Error('DB connection lost'));

      await expect(controller.getStatus('pay-uuid')).rejects.toThrow('DB connection lost');
    });
  });
});
