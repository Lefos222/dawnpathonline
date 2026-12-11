import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { credit } = vi.hoisted(() => ({ credit: vi.fn(async () => ({ data: 0, error: null })) }));

vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: { rpc: credit },
}));

const { handleXsollaWebhook } = await import('@/lib/xsolla-webhook.server');
const { DIAMOND_PACK } = await import('@/lib/diamonds');

const SECRET = 'test-webhook-secret';
const signature = (body: string) => createHash('sha1').update(body + SECRET).digest('hex');

function notification(payload: Record<string, unknown>, signed = true) {
  const body = JSON.stringify(payload);
  return new Request('http://localhost/api/xsolla-webhook', {
    method: 'POST',
    headers: { authorization: `Signature ${signed ? signature(body) : 'f'.repeat(40)}` },
    body,
  });
}

describe('xsolla webhook', () => {
  beforeEach(() => {
    vi.stubEnv('XSOLLA_WEBHOOK_SECRET', SECRET);
    credit.mockClear();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects a body whose signature does not match', async () => {
    const response = await handleXsollaWebhook(
      notification({ notification_type: 'payment', user: { id: 'u1' }, transaction: { id: 7 }, purchase: { items: [{ sku: DIAMOND_PACK.sku, quantity: 1 }] } }, false),
    );
    expect(response.status).toBe(401);
    expect(credit).not.toHaveBeenCalled();
  });

  it('answers user_validation when the user id is present', async () => {
    const response = await handleXsollaWebhook(notification({ notification_type: 'user_validation', user: { id: 'u1' } }));
    expect(response.status).toBe(200);
  });

  it('credits the mapped diamonds once for a paid purchase', async () => {
    const response = await handleXsollaWebhook(
      notification({
        notification_type: 'payment',
        user: { id: 'u1' },
        transaction: { id: 'tx-7' },
        purchase: { items: [{ sku: DIAMOND_PACK.sku, quantity: 2 }] },
      }),
    );
    expect(response.status).toBe(204);
    expect(credit).toHaveBeenCalledWith('credit_diamonds', {
      p_provider_tx_id: 'tx-7',
      p_user_id: 'u1',
      p_sku: DIAMOND_PACK.sku,
      p_diamonds: DIAMOND_PACK.diamonds * 2,
    });
  });

  it('ignores SKUs the server does not sell', async () => {
    const response = await handleXsollaWebhook(
      notification({ notification_type: 'payment', user: { id: 'u1' }, transaction: { id: 'tx-8' }, purchase: { items: [{ sku: 'gold_pack', quantity: 1 }] } }),
    );
    expect(response.status).toBe(204);
    expect(credit).not.toHaveBeenCalled();
  });
});
