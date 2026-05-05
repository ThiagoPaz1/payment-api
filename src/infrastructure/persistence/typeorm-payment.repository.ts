import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../../domain/payment/payment.entity';
import { PaymentRepositoryPort } from '../../domain/payment/payment-repository.port';
import { PaymentOrmEntity } from './payment.orm-entity';

@Injectable()
export class TypeOrmPaymentRepository implements PaymentRepositoryPort {
  constructor(
    @InjectRepository(PaymentOrmEntity)
    private readonly ormRepo: Repository<PaymentOrmEntity>,
  ) {}

  async save(payment: Payment): Promise<Payment> {
    const saved = await this.ormRepo.save(this.toOrm(payment));
    return this.toDomain(saved);
  }

  async findById(id: string): Promise<Payment | null> {
    const orm = await this.ormRepo.findOneBy({ id });
    return orm ? this.toDomain(orm) : null;
  }

  private toOrm(payment: Payment): PaymentOrmEntity {
    const orm = new PaymentOrmEntity();
    orm.id = payment.id;
    orm.externalTxId = payment.externalTxId;
    orm.amount = payment.amount;
    orm.currency = payment.currency;
    orm.method = payment.method;
    orm.productId = payment.productId;
    orm.status = payment.status;
    orm.createdAt = payment.createdAt;
    orm.updatedAt = payment.updatedAt;
    return orm;
  }

  private toDomain(orm: PaymentOrmEntity): Payment {
    const payment = new Payment();
    payment.id = orm.id;
    payment.externalTxId = orm.externalTxId;
    payment.amount = orm.amount;
    payment.currency = orm.currency;
    payment.method = orm.method;
    payment.productId = orm.productId;
    payment.status = orm.status;
    payment.createdAt = orm.createdAt;
    payment.updatedAt = orm.updatedAt;
    return payment;
  }
}
