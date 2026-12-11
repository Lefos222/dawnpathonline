import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getWallet, createXsollaCheckout } = vi.hoisted(() => ({
  getWallet: vi.fn(async () => ({ diamonds: 250 })),
  createXsollaCheckout: vi.fn(async () => ({ checkoutUrl: 'https://sandbox-secure.xsolla.com/paystation4/?token=abc' })),
}));

vi.mock('@/lib/wallet.functions', () => ({ getWallet, createXsollaCheckout }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));

import { DiamondShop } from '@/components/game/diamond-shop';

function mount(userId: string | null = 'user-1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <DiamondShop userId={userId} onSignIn={() => {}} />
    </QueryClientProvider>,
  );
}

describe('the diamond purse', () => {
  beforeEach(() => {
    getWallet.mockClear();
    createXsollaCheckout.mockClear();
  });

  it('shows the balance the server returns', async () => {
    mount();
    expect(await screen.findByText('250 diamonds')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buy 100 Diamonds ($100)' })).toBeInTheDocument();
  });

  it('re-reads the balance with the refresh button', async () => {
    mount();
    await screen.findByText('250 diamonds');
    getWallet.mockResolvedValueOnce({ diamonds: 350 });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh diamonds' }));
    expect(await screen.findByText('350 diamonds')).toBeInTheDocument();
  });

  it('opens the checkout in a tab opened before the request', async () => {
    const tab = { location: { href: '' }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    mount();
    await screen.findByText('250 diamonds');

    fireEvent.click(screen.getByRole('button', { name: 'Buy 100 Diamonds ($100)' }));

    await waitFor(() => expect(tab.location.href).toBe('https://sandbox-secure.xsolla.com/paystation4/?token=abc'));
    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0]?.[1]).toBe('_blank');
    expect(createXsollaCheckout).toHaveBeenCalledTimes(1);
    open.mockRestore();
  });
});
