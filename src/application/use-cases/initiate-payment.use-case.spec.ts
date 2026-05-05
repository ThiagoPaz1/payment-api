import { InitiatePaymentUseCase } from './initiate-payment.use-case';
import { PaymentMethod } from '../../domain/payment/payment-method.enum';
import { PaymentStatus } from '../../domain/payment/payment-status.enum';
import { PaymentRepositoryPort } from '../../domain/payment/payment-repository.port';
import { PaymentGatewayPort } from '../../domain/payment/payment-gateway.port';

describe('InitiatePaymentUseCase', () => {
  let useCase: InitiatePaymentUseCase;
  let mockRepository: jest.Mocked<PaymentRepositoryPort>;
  let mockGateway: jest.Mocked<PaymentGatewayPort>;

  beforeEach(() => {
    mockRepository = { save: jest.fn(), findById: jest.fn() };
    mockGateway = { initiatePayment: jest.fn(), getPaymentStatus: jest.fn() };
    useCase = new InitiatePaymentUseCase(mockRepository, mockGateway);
  });

  it('calls the gateway with mapped fields and saves the result', async () => {
    mockGateway.initiatePayment.mockResolvedValue({ externalTxId: 'ext-123', status: 'pending' });
    mockRepository.save.mockImplementation(async (p) => p);

    const result = await useCase.execute({
      amount: 3452,
      currency: 'BRL',
      method: PaymentMethod.PAYPAL,
      productId: 'prod-uuid',
    });

    expect(mockGateway.initiatePayment).toHaveBeenCalledWith({
      amount: 3452,
      currency: 'BRL',
      method: PaymentMethod.PAYPAL,
      productId: 'prod-uuid',
    });
    expect(mockRepository.save).toHaveBeenCalledTimes(1);
    expect(result.externalTxId).toBe('ext-123');
    expect(result.status).toBe(PaymentStatus.PENDING);
    expect(result.id).toBeDefined();
  });

  it('maps "completed" external status to COMPLETED', async () => {
    mockGateway.initiatePayment.mockResolvedValue({ externalTxId: 'ext-456', status: 'completed' });
    mockRepository.save.mockImplementation(async (p) => p);

    const result = await useCase.execute({
      amount: 1000,
      currency: 'USD',
      method: PaymentMethod.CREDIT_CARD,
      productId: 'prod-2',
    });

    expect(result.status).toBe(PaymentStatus.COMPLETED);
  });

  it('defaults to PENDING for unknown external status', async () => {
    mockGateway.initiatePayment.mockResolvedValue({ externalTxId: 'ext-789', status: 'processing' });
    mockRepository.save.mockImplementation(async (p) => p);

    const result = await useCase.execute({
      amount: 500,
      currency: 'BRL',
      method: PaymentMethod.PIX,
      productId: 'prod-3',
    });

    expect(result.status).toBe(PaymentStatus.PENDING);
  });

  it('propagates gateway errors', async () => {
    mockGateway.initiatePayment.mockRejectedValue(new Error('Gateway unavailable'));

    await expect(
      useCase.execute({ amount: 100, currency: 'BRL', method: PaymentMethod.PIX, productId: 'p' }),
    ).rejects.toThrow('Gateway unavailable');
  });
});
