// Display arithmetic for the static demo, applied to sample data only.
// The real forecasting, risk and matching services are planned for the FastAPI backend (after Dec 11).
// Type-only imports keep this file runnable by scripts/check-logic.mjs under plain Node.
import type { Account, Batch, Supplier } from './types';

export const money = (n: number) => '৳' + Math.round(n).toLocaleString('en-IN');

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export const formatDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** Brief §09: risk = max(0, batch stock − expected sales before expiry). */
export const atRisk = (b: Batch) => Math.max(0, b.qty - b.expectedSalesBeforeExpiry);

export const discountedPrice = (price: number, pct: number) => Math.round((price * (100 - pct)) / 100);

export const isDiscount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 90;

/** StockBridge transfers priced at cost + 12.5% (cost 80 → 90, as in the brief's scenario). */
export const transferPrice = (b: Batch) => Math.round(b.costPrice * 1.125);
export const SUGGESTED_DISCOUNT = 25;

export type RescueKind = 'transfer' | 'return' | 'freshdeal';
export type RescueStep = { kind: RescueKind; units: number; unitValue: number; value: number; detail: string };

/**
 * Splits at-risk units across recovery routes, best value per unit first.
 * Supplier return only when an authorised policy covers the product; transfer only up to a nearby shop's request.
 * Illustrative: assumes every unit offered is sold or accepted.
 */
export function rescuePlan(
  b: Batch,
  supplier: Supplier | undefined,
  request: { quantity: number; shopName: string } | undefined,
  discount = SUGGESTED_DISCOUNT,
): RescueStep[] {
  const routes: { kind: RescueKind; unitValue: number; cap: number; detail: string }[] = [
    { kind: 'freshdeal', unitValue: discountedPrice(b.price, discount), cap: Infinity, detail: `${discount}% off for nearby shoppers` },
  ];
  if (request) routes.push({ kind: 'transfer', unitValue: transferPrice(b), cap: request.quantity, detail: `${request.shopName} asked for ${request.quantity}` });
  if (supplier && supplier.returnCovers.includes(b.productId))
    routes.push({ kind: 'return', unitValue: Math.round(b.costPrice * supplier.returnCredit), cap: Infinity, detail: `${supplier.name} return policy on file` });
  // On equal value, capped routes (stock leaving the shop) go before an open-ended discount.
  routes.sort((x, y) => y.unitValue - x.unitValue || x.cap - y.cap);

  let left = atRisk(b);
  const steps: RescueStep[] = [];
  for (const r of routes) {
    if (left <= 0) break;
    const units = Math.min(left, r.cap);
    steps.push({ kind: r.kind, units, unitValue: r.unitValue, value: units * r.unitValue, detail: r.detail });
    left -= units;
  }
  return steps;
}

export type ShopQuote = { shopId: string; total: number; missing: string[] };
export type SplitLine = { productId: string; shopId: string; qty: number; lineTotal: number };

/** Prices the same basket at every shop, plus the cheapest split across shops. */
export function compareBasket(
  basket: Record<string, number>,
  prices: Record<string, Record<string, number | null>>,
  shopIds: string[],
) {
  const items = Object.entries(basket).filter(([, q]) => q > 0);
  const quotes: ShopQuote[] = shopIds.map(shopId => {
    let total = 0;
    const missing: string[] = [];
    for (const [pid, qty] of items) {
      const p = prices[pid]?.[shopId];
      if (p == null) missing.push(pid);
      else total += p * qty;
    }
    return { shopId, total, missing };
  });
  const split: SplitLine[] = [];
  for (const [pid, qty] of items) {
    const best = shopIds
      .map(s => ({ s, p: prices[pid]?.[s] }))
      .filter((x): x is { s: string; p: number } => x.p != null)
      .sort((a, b) => a.p - b.p)[0];
    if (best) split.push({ productId: pid, shopId: best.s, qty, lineTotal: best.p * qty });
  }
  return { quotes, split, splitTotal: split.reduce((t, l) => t + l.lineTotal, 0), stops: new Set(split.map(l => l.shopId)).size };
}

/** Bangladeshi mobile number: 01[3-9] and eight digits, with an optional +88 and spaces or dashes. */
export const isBdMobile = (v: string) => /^(?:\+?88)?01[3-9]\d{8}$/.test(v.replace(/[\s-]/g, ''));

/** First problem with an account's details, or null. Shop owners must say which shop and where it is. */
export function accountError(a: Account): string | null {
  if (!a.name.trim()) return 'Add your name.';
  if (a.phone && !isBdMobile(a.phone)) return 'Use an 11-digit mobile number, for example 01712-345678.';
  if (a.role !== 'retailer') return null;
  if (!a.phone) return 'Add a mobile number shoppers and shops can reach.';
  const s = a.shop;
  if (!s?.name.trim()) return 'Add your shop’s name.';
  if (!s.area.trim()) return 'Add the area your shop is in.';
  if (!s.address.trim()) return 'Add the shop’s street address.';
  return null;
}
