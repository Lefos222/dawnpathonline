/**
 * Diamond pack catalog. The SKU must match the item created in the Xsolla
 * project; both the checkout route and the webhook map it server-side, so the
 * browser can never choose a price or a diamond amount.
 */
export const DIAMOND_PACK = {
  sku: 'dawnpath_100_diamonds',
  diamonds: 100,
  priceLabel: '$100',
} as const;

/** SKU -> diamonds awarded per purchased quantity. Unknown SKUs are ignored. */
export const DIAMONDS_BY_SKU: Record<string, number> = {
  [DIAMOND_PACK.sku]: DIAMOND_PACK.diamonds,
};
