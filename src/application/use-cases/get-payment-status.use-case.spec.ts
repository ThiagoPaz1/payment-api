import { GetPaymentStatusUseCase } from './get-payment-status.use-case';
import { Payment } from '../../domain/payment/payment.entity';
import { PaymentMethod } from '../../domain/payment/payment-method.enum';
import { PaymentStatus } from '../../domain/payment/payment-status.enum';
import { PaymentNotFoundError } from '../../domain/payment/errors/payment-not-found.error';
import { PaymentRepositoryPort } from '../../domain/payment/payment-repository.port';
import { PaymentGatewayPort } from '../../domain/payment/payment-gateway.port';

const makePayment = (status = PaymentStatus.PENDING): Payment => {
  const p = new Payment();
  p.id = 'pay-id';
  p.externalTxId = 'ext-123';
  p.amount = 3452;
  p.currency = 'BRL';
  p.method = PaymentMethod.PAYPAL;
  p.productId = 'prod-uuid';
  p.status = status;
  p.createdAt = new Date();
  p.updatedAt = new Date();
  return p;
};

describe('GetPaymentStatusUseCase', () => {
  let useCase: GetPaymentStatusUseCase;
  let mockRepository: jest.Mocked<PaymentRepositoryPort>;
  let mockGateway: jest.Mocked<PaymentGatewayPort>;

  beforeEach(() => {
    mockRepository = { save: jest.fn(), findById: jest.fn() };
    mockGateway = { initiatePayment: jest.fn(), getPaymentStatus: jest.fn() };
    useCase = new GetPaymentStatusUseCase(mockRepository, mockGateway);
  });

  it('throws PaymentNotFoundError when payment does not exist', async () => {
    mockRepository.findById.mockResolvedValue(null);
    await expect(useCase.execute('missing-id')).rejects.toThrow(PaymentNotFoundError);
  });

  it('polls the gateway and updates status when payment is PENDING', async () => {
    mockRepository.findById.mockResolvedValue(makePayment(PaymentStatus.PENDING));
    mockGateway.getPaymentStatus.mockResolvedValue({ status: 'completed' });
    mockRepository.save.mockImplementation(async (p) => p);

    const result = await useCase.execute('pay-id');

    expect(mockGateway.getPaymentStatus).toHaveBeenCalledWith('ext-123');
    expect(mockRepository.save).toHaveBeenCalledTimes(1);
    expect(result.status).toBe(PaymentStatus.COMPLETED);
  });

  it('skips the gateway and returns cached status when payment is already COMPLETED', async () => {
    mockRepository.findById.mockResolvedValue(makePayment(PaymentStatus.COMPLETED));

    const result = await useCase.execute('pay-id');

    expect(mockGateway.getPaymentStatus).not.toHaveBeenCalled();
    expect(mockRepository.save).not.toHaveBeenCalled();
    expect(result.status).toBe(PaymentStatus.COMPLETED);
  });

  it('skips the gateway and returns cached status when payment is already FAILED', async () => {
    mockRepository.findById.mockResolvedValue(makePayment(PaymentStatus.FAILED));

    const result = await useCase.execute('pay-id');

    expect(mockGateway.getPaymentStatus).not.toHaveBeenCalled();
    expect(result.status).toBe(PaymentStatus.FAILED);
  });
});
