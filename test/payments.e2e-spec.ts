import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { GenericContainer, StartedTestContainer } from 'testcontainers';
import * as supertest from 'supertest';
import * as nock from 'nock';
import { AppModule } from '../src/app.module';

const EXTERNAL_URL = 'http://external.provider.com';
const PRODUCT_ID = '123e4567-e89b-12d3-a456-426614174000';

describe('Payments API (e2e)', () => {
  let app: INestApplication;
  let container: StartedTestContainer;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let request: any;

  beforeAll(async () => {
    container = await new GenericContainer('postgres:16-alpine')
      .withEnvironment({
        POSTGRES_USER: 'test',
        POSTGRES_PASSWORD: 'test',
        POSTGRES_DB: 'payments_test',
      })
      .withExposedPorts(5432)
      .start();

    process.env.DB_HOST = container.getHost();
    process.env.DB_PORT = String(container.getMappedPort(5432));
    process.env.DB_USERNAME = 'test';
    process.env.DB_PASSWORD = 'test';
    process.env.DB_NAME = 'payments_test';
    process.env.PAYMENT_PROVIDER_URL = EXTERNAL_URL;
    process.env.NODE_ENV = 'test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    app.setGlobalPrefix('api/v1');
    await app.init();

    request = supertest(app.getHttpServer());

    nock.disableNetConnect();
    nock.enableNetConnect(/127\.0\.0\.1|localhost/);
  }, 120_000);

  afterAll(async () => {
    nock.enableNetConnect();
    await app.close();
    await container.stop();
  });

  afterEach(() => nock.cleanAll());

  describe('POST /api/v1/payments', () => {
    it('creates a payment and returns 201 with payment_id and status', async () => {
      nock(EXTERNAL_URL)
        .post('/init-payment')
        .reply(200, { transaction_id: 'ext-e2e-001', status: 'pending' });

      const res = await request.post('/api/v1/payments').send({
        amount: 3452,
        currency: 'BRL',
        method: 'PAYPAL',
        product_id: PRODUCT_ID,
      });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        status: 'PENDING',
        amount: 3452,
        currency: 'BRL',
        method: 'PAYPAL',
        product_id: PRODUCT_ID,
      });
      expect(res.body.payment_id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it('returns 400 when required fields are missing', async () => {
      const res = await request.post('/api/v1/payments').send({ amount: 100 });
      expect(res.status).toBe(400);
    });

    it('returns 400 for an invalid payment method', async () => {
      const res = await request.post('/api/v1/payments').send({
        amount: 100,
        currency: 'BRL',
        method: 'INVALID_METHOD',
        product_id: PRODUCT_ID,
      });
      expect(res.status).toBe(400);
    });

    it('returns 400 for a non-integer amount', async () => {
      const res = await request.post('/api/v1/payments').send({
        amount: 34.52,
        currency: 'BRL',
        method: 'PAYPAL',
        product_id: PRODUCT_ID,
      });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/v1/payments/:paymentId', () => {
    it('updates and returns COMPLETED when provider reports completed', async () => {
      nock(EXTERNAL_URL)
        .post('/init-payment')
        .reply(200, { transaction_id: 'ext-e2e-002', status: 'pending' });

      const createRes = await request.post('/api/v1/payments').send({
        amount: 1000,
        currency: 'USD',
        method: 'CREDIT_CARD',
        product_id: PRODUCT_ID,
      });

      expect(createRes.status).toBe(201);
      const paymentId = createRes.body.payment_id;

      nock(EXTERNAL_URL)
        .get('/payment-status/ext-e2e-002')
        .reply(200, { transaction_id: 'ext-e2e-002', status: 'completed' });

      const statusRes = await request.get(`/api/v1/payments/${paymentId}`);

      expect(statusRes.status).toBe(200);
      expect(statusRes.body.status).toBe('COMPLETED');
      expect(statusRes.body.payment_id).toBe(paymentId);
    });

    it('returns 404 for an unknown paymentId', async () => {
      const res = await request.get('/api/v1/payments/00000000-0000-0000-0000-000000000000');
      expect(res.status).toBe(404);
    });

    it('returns 400 for a non-UUID paymentId', async () => {
      const res = await request.get('/api/v1/payments/not-a-uuid');
      expect(res.status).toBe(400);
    });
  });
});
