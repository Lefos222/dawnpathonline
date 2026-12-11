import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { DIAMOND_PACK } from './diamonds';
import { walletReader } from './wallet-db';

const XSOLLA_TOKEN_URL = (projectId: string) =>
  `https://store.xsolla.com/api/v3/project/${encodeURIComponent(projectId)}/admin/payment/token`;

/** The signed-in player's diamond balance. Rows are created on the first credit. */
export const getWallet = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ diamonds: number }> => {
    const { data, error } = await walletReader(context.supabase)
      .from('wallets')
      .select('diamonds')
      .eq('user_id', context.userId)
      .maybeSingle();

    if (error) {
      // 42P01 / PGRST205: the migration that creates the wallet has not been applied yet.
      if (/does not exist|schema cache/i.test(error.message)) {
        throw new Error('The diamond purse is not set up yet. Apply the diamond wallet migration first.');
      }
      throw new Error(error.message);
    }

    return { diamonds: data?.diamonds ?? 0 };
  });

/**
 * Opens a Xsolla sandbox payment token for the signed-in player.
 *
 * Nothing about the purchase comes from the request: the buyer is the
 * authenticated user, and the SKU, quantity, price and diamond amount are all
 * fixed server-side.
 */
export const createXsollaCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ checkoutUrl: string }> => {
    const merchantId = process.env['XSOLLA_MERCHANT_ID'];
    const projectId = process.env['XSOLLA_PROJECT_ID'];
    const apiKey = process.env['XSOLLA_API_KEY'];

    if (!merchantId || !projectId || !apiKey) {
      throw new Error('Xsolla checkout is not configured yet.');
    }

    const email = typeof context.claims['email'] === 'string' ? context.claims['email'] : undefined;
    const credentials = btoa(`${merchantId}:${apiKey}`);

    const response = await fetch(XSOLLA_TOKEN_URL(projectId), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${credentials}`,
      },
      body: JSON.stringify({
        user: {
          id: { value: context.userId },
          ...(email ? { email: { value: email } } : {}),
        },
        settings: { mode: 'sandbox' },
        purchase: { items: [{ sku: DIAMOND_PACK.sku, quantity: 1 }] },
      }),
    });

    if (!response.ok) {
      console.error('[xsolla] payment token request failed', response.status, await response.text());
      throw new Error('Xsolla could not open a sandbox checkout. Please try again.');
    }

    const payload = (await response.json()) as { token?: string };
    if (!payload.token) throw new Error('Xsolla returned no checkout token.');

    return { checkoutUrl: `https://sandbox-secure.xsolla.com/paystation4/?token=${payload.token}` };
  });
