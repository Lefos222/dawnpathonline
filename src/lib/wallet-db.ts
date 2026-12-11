/**
 * Minimal typed view of the diamond tables created by
 * `supabase/migrations/20261211090000_diamond_wallets.sql`.
 *
 * The generated Supabase `Database` type is owned by Lovable Cloud and is not
 * edited by hand, so the wallet rows and the `credit_diamonds` function are
 * described here instead.
 */

export type WalletRow = { diamonds: number };

export type WalletReader = {
  from(table: 'wallets'): {
    select(columns: 'diamonds'): {
      eq(
        column: 'user_id',
        value: string,
      ): {
        maybeSingle(): PromiseLike<{ data: WalletRow | null; error: { message: string } | null }>;
      };
    };
  };
};

export type DiamondCredit = {
  rpc(
    fn: 'credit_diamonds',
    args: {
      p_provider_tx_id: string;
      p_user_id: string;
      p_sku: string;
      p_diamonds: number;
    },
  ): PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

export const walletReader = (client: unknown) => client as WalletReader;
export const diamondCredit = (client: unknown) => client as DiamondCredit;
