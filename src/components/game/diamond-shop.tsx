import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Gem, RefreshCw, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DIAMOND_PACK } from '@/lib/diamonds';
import { createXsollaCheckout, getWallet } from '@/lib/wallet.functions';

/** Account-level diamond purse: the balance is read from the server and only the webhook credits it. */
export function DiamondShop({ userId, onSignIn }: { userId: string | null; onSignIn: () => void }) {
  const readWallet = useServerFn(getWallet);
  const openCheckout = useServerFn(createXsollaCheckout);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState('');
  const wallet = useQuery({ queryKey: ['dawn-wallet', userId], queryFn: () => readWallet(), enabled: !!userId, refetchOnWindowFocus: true });

  const diamonds = wallet.data?.diamonds ?? 0;
  const failure = notice || (wallet.isError ? (wallet.error instanceof Error ? wallet.error.message : 'Your purse could not be opened.') : '');

  async function buy() {
    if (!userId) { onSignIn(); return; }
    setNotice('');
    // Open the tab inside the click itself: awaiting the checkout first would let browsers block it.
    const tab = window.open('', '_blank');
    setBuying(true);
    try {
      const { checkoutUrl } = await openCheckout();
      if (tab) tab.location.href = checkoutUrl;
      else window.open(checkoutUrl, '_blank', 'noopener');
    } catch (error) {
      tab?.close();
      setNotice(error instanceof Error ? error.message : 'The Xsolla checkout could not be opened.');
    } finally {
      setBuying(false);
    }
  }

  return <section className="daily-section diamond-purse" aria-label="Diamonds">
    <div>
      <Gem />
      <div>
        <h2>Diamonds</h2>
        <p>{wallet.isPending ? 'Counting your diamonds…' : `${diamonds.toLocaleString()} diamonds`}</p>
      </div>
    </div>
    <div className="diamond-actions">
      <div className="diamond-buttons">
        <Button variant="outline" onClick={() => void wallet.refetch()} disabled={wallet.isFetching} aria-label="Refresh diamonds"><RefreshCw />Refresh</Button>
        <Button className="gothic-button" onClick={() => void buy()} disabled={buying}>{buying ? 'Opening Xsolla…' : `Buy ${DIAMOND_PACK.diamonds} Diamonds (${DIAMOND_PACK.priceLabel})`}<ShoppingBag /></Button>
      </div>
      {failure && <p className="diamond-notice" role="alert">{failure}</p>}
    </div>
  </section>;
}
