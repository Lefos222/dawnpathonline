/**
 * Xsolla webhook handling for the diamond wallet.
 *
 * Runs on the app's own server as the public `POST /api/xsolla-webhook` route:
 * no user session is required, the caller is authenticated by Xsolla's
 * signature instead. Diamonds are credited only here, through the
 * `credit_diamonds` database function, never from the browser.
 */
import { DIAMONDS_BY_SKU } from './diamonds';
import { diamondCredit } from './wallet-db';

type XsollaUser = { id?: string | { value?: string } };

type XsollaNotification = {
  notification_type?: string;
  user?: XsollaUser;
  transaction?: { id?: string | number };
  purchase?: { items?: { sku?: string; quantity?: number }[] };
};

const HEX = Array.from({ length: 256 }, (_, index) => index.toString(16).padStart(2, '0'));

async function sha1Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => HEX[byte]).join('');
}

/** Constant-time string comparison, so a wrong signature cannot be timed out byte by byte. */
function constantTimeEqual(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= (a[index] ?? 0) ^ (b[index] ?? 0);
  return difference === 0;
}

async function signatureMatches(header: string | null, rawBody: string, secret: string): Promise<boolean> {
  if (!header) return false;
  const [scheme, signature] = header.trim().split(/\s+/);
  if (!signature || scheme?.toLowerCase() !== 'signature') return false;
  const expected = await sha1Hex(rawBody + secret);
  return constantTimeEqual(signature.toLowerCase(), expected);
}

function userIdOf(user: XsollaUser | undefined): string {
  if (typeof user?.id === 'string') return user.id;
  return user?.id?.value ?? '';
}

export async function handleXsollaWebhook(request: Request): Promise<Response> {
  // The signature covers the exact bytes Xsolla sent, so read the raw text first.
  const rawBody = await request.text();
  const secret = process.env['XSOLLA_WEBHOOK_SECRET'];

  if (!secret) {
    console.error('[xsolla] XSOLLA_WEBHOOK_SECRET is not configured');
    return new Response('Webhook not configured', { status: 500 });
  }

  if (!(await signatureMatches(request.headers.get('authorization'), rawBody, secret))) {
    return new Response('Invalid signature', { status: 401 });
  }

  let notification: XsollaNotification;
  try {
    notification = JSON.parse(rawBody) as XsollaNotification;
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  if (notification.notification_type === 'user_validation') {
    if (!userIdOf(notification.user)) return new Response('Missing user', { status: 400 });
    return new Response(null, { status: 200 });
  }

  if (notification.notification_type === 'payment') {
    const userId = userIdOf(notification.user);
    const providerTxId = notification.transaction?.id != null ? String(notification.transaction.id) : '';
    if (!userId || !providerTxId) return new Response('Missing payment details', { status: 400 });

    const credited = (notification.purchase?.items ?? [])
      .map(item => ({
        sku: item.sku ?? '',
        diamonds: DIAMONDS_BY_SKU[item.sku ?? ''] ?? 0,
        quantity: Number.isFinite(item.quantity) && (item.quantity as number) > 0 ? Math.floor(item.quantity as number) : 1,
      }))
      // Unknown SKUs are ignored: they are never credited.
      .filter(item => item.diamonds > 0);

    if (credited.length > 0) {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const credit = diamondCredit(supabaseAdmin);

      for (const item of credited) {
        // One purchase is one provider transaction; extra items keep their own id.
        const txId = credited.length > 1 ? `${providerTxId}:${item.sku}` : providerTxId;
        const { error } = await credit.rpc('credit_diamonds', {
          p_provider_tx_id: txId,
          p_user_id: userId,
          p_sku: item.sku,
          p_diamonds: item.diamonds * item.quantity,
        });
        if (error) {
          console.error('[xsolla] credit_diamonds failed', error.message);
          return new Response('Could not credit diamonds', { status: 500 });
        }
      }
    }

    return new Response(null, { status: 204 });
  }

  // Every other notification type is acknowledged and ignored.
  return new Response(null, { status: 204 });
}
