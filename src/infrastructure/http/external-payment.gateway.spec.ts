import * as nock from 'nock';
import { ExternalPaymentGateway } from './external-payment.gateway';

const BASE_URL = 'http://external.provider.com';

describe('ExternalPaymentGateway', () => {
  let gateway: ExternalPaymentGateway;

  beforeEach(() => {
    gateway = new ExternalPaymentGateway(BASE_URL);
    nock.disableNetConnect();
  });

  afterEach(() => nock.cleanAll());

  afterAll(() => nock.enableNetConnect());

  describe('initiatePayment', () => {
    it('maps PAYPAL to pay-pal and returns externalTxId + status', async () => {
      nock(BASE_URL)
        .post('/init-payment', {
          money: { amount: 3452, currency: 'BRL' },
          payment_method: 'pay-pal',
          product_id: 'prod-uuid',
        })
        .reply(200, { transaction_id: 'ext-tx-123', status: 'pending' });

      const result = await gateway.initiatePayment({
        amount: 3452,
        currency: 'BRL',
        method: 'PAYPAL',
        productId: 'prod-uuid',
      });

      expect(result).toEqual({ externalTxId: 'ext-tx-123', status: 'pending' });
    });

    it('maps CREDIT_CARD to credit-card', async () => {
      nock(BASE_URL)
        .post('/init-payment', (body) => body.payment_method === 'credit-card')
        .reply(200, { transaction_id: 'ext-tx-456', status: 'pending' });

      const result = await gateway.initiatePayment({
        amount: 1000,
        currency: 'USD',
        method: 'CREDIT_CARD',
        productId: 'prod-2',
      });

      expect(result.externalTxId).toBe('ext-tx-456');
    });

    it('throws when external provider returns an error', async () => {
      nock(BASE_URL).post('/init-payment').reply(500, { error: 'internal error' });

      await expect(
        gateway.initiatePayment({ amount: 100, currency: 'BRL', method: 'PIX', productId: 'p' }),
      ).rejects.toThrow('External provider error on initiate: 500');
    });
  });

  describe('getPaymentStatus', () => {
    it('returns the status from the external provider', async () => {
      nock(BASE_URL)
        .get('/payment-status/ext-tx-123')
        .reply(200, { transaction_id: 'ext-tx-123', status: 'completed' });

      const result = await gateway.getPaymentStatus('ext-tx-123');

      expect(result).toEqual({ status: 'completed' });
    });

    it('throws when the provider returns 404', async () => {
      nock(BASE_URL).get('/payment-status/unknown').reply(404, { error: 'not found' });

      await expect(gateway.getPaymentStatus('unknown')).rejects.toThrow(
        'External provider error on status check: 404',
      );
    });
  });
});
