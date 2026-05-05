import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TypeOrmPaymentRepository } from './typeorm-payment.repository';
import { PaymentOrmEntity } from './payment.orm-entity';
import { Payment } from '../../domain/payment/payment.entity';
import { PaymentMethod } from '../../domain/payment/payment-method.enum';
import { PaymentStatus } from '../../domain/payment/payment-status.enum';

const makeOrmEntity = (): PaymentOrmEntity => {
  const orm = new PaymentOrmEntity();
  orm.id = 'pay-uuid';
  orm.externalTxId = 'ext-123';
  orm.amount = 3452;
  orm.currency = 'BRL';
  orm.method = PaymentMethod.PAYPAL;
  orm.productId = 'prod-uuid';
  orm.status = PaymentStatus.PENDING;
  orm.createdAt = new Date('2024-01-01');
  orm.updatedAt = new Date('2024-01-01');
  return orm;
};

const makeDomainPayment = (): Payment => {
  const p = new Payment();
  p.id = 'pay-uuid';
  p.externalTxId = 'ext-123';
  p.amount = 3452;
  p.currency = 'BRL';
  p.method = PaymentMethod.PAYPAL;
  p.productId = 'prod-uuid';
  p.status = PaymentStatus.PENDING;
  p.createdAt = new Date('2024-01-01');
  p.updatedAt = new Date('2024-01-01');
  return p;
};

describe('TypeOrmPaymentRepository', () => {
  let repository: TypeOrmPaymentRepository;
  let mockOrmRepo: { save: jest.Mock; findOneBy: jest.Mock };

  beforeEach(async () => {
    mockOrmRepo = { save: jest.fn(), findOneBy: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TypeOrmPaymentRepository,
        { provide: getRepositoryToken(PaymentOrmEntity), useValue: mockOrmRepo },
      ],
    }).compile();

    repository = module.get<TypeOrmPaymentRepository>(TypeOrmPaymentRepository);
  });

  describe('save', () => {
    it('persists the domain entity and returns a mapped domain entity', async () => {
      const savedOrm = makeOrmEntity();
      mockOrmRepo.save.mockResolvedValue(savedOrm);

      const result = await repository.save(makeDomainPayment());

      expect(mockOrmRepo.save).toHaveBeenCalledTimes(1);
      const ormArg = mockOrmRepo.save.mock.calls[0][0] as PaymentOrmEntity;
      expect(ormArg.id).toBe('pay-uuid');
      expect(ormArg.externalTxId).toBe('ext-123');
      expect(ormArg.amount).toBe(3452);
      expect(ormArg.method).toBe(PaymentMethod.PAYPAL);

      expect(result).toBeInstanceOf(Payment);
      expect(result.id).toBe('pay-uuid');
      expect(result.status).toBe(PaymentStatus.PENDING);
    });
  });

  describe('findById', () => {
    it('returns a mapped domain entity when the ORM record exists', async () => {
      mockOrmRepo.findOneBy.mockResolvedValue(makeOrmEntity());

      const result = await repository.findById('pay-uuid');

      expect(mockOrmRepo.findOneBy).toHaveBeenCalledWith({ id: 'pay-uuid' });
      expect(result).not.toBeNull();
      expect(result.id).toBe('pay-uuid');
      expect(result.currency).toBe('BRL');
    });

    it('returns null when no record is found', async () => {
      mockOrmRepo.findOneBy.mockResolvedValue(null);

      const result = await repository.findById('unknown-id');

      expect(result).toBeNull();
    });
  });
});
