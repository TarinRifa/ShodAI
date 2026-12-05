// Display arithmetic for the static demo, applied to sample data only.
// The real forecasting, risk and matching services are planned for the FastAPI backend (after Dec 11).
// Type-only imports keep this file runnable by scripts/check-logic.mjs under plain Node.
import type { Account, Batch, Supplier } from './types';

export const money = (n: number) => '৳' + Math.round(n).toLocaleString('en-IN');

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Expiry date for goods that do not expire (kitchenware, stationery); sorts after every real date. */
export const NO_EXPIRY = '2099-12-31';

/** Day and month; the year too when it is not 2026. */
export const formatDate = (iso: string) => iso === NO_EXPIRY ? 'No expiry'
  : new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: iso.startsWith('2026') ? undefined : 'numeric' });

/** Brief §09: risk = max(0, batch stock − expected sales before expiry). */
export const atRisk = (b: Batch) => Math.max(0, b.qty - b.expectedSalesBeforeExpiry);

export const discountedPrice = (price: number, pct: number) => Math.round((price * (100 - pct)) / 100);

export const isDiscount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 90;

/** StockBridge transfers priced at cost + 12.5% (cost 80 → 90, as in the brief's scenario), but never more than
 * halfway to our shelf price, so the shop that asked can still resell at a profit on thin-margin goods. */
export const transferPrice = (b: Batch) => Math.round(Math.min(b.costPrice * 1.125, (b.costPrice + b.price) / 2));
export const SUGGESTED_DISCOUNT = 25;

const COVER_DAYS = 7; // order enough for a week after the delivery arrives
/** StockMind's reorder: forecast demand over lead time plus a week, plus safety stock, minus what is on the shelf. */
export function reorderPlan(pl: { forecast: number[]; leadTimeDays: number; safetyStock: number }, stock: number) {
  const horizon = pl.leadTimeDays + COVER_DAYS;
  const demand = pl.forecast.slice(0, horizon).reduce((a, b) => a + b, 0);
  return { horizon, demand, order: Math.max(0, demand + pl.safetyStock - stock) };
}

/** Markdown steps ShodAI weighs; a batch's salesPerDay gives one sales rate per step. */
export const STEPS = [0, 5, 10, 15, 20, 25];
/** Units sold a day at each step: the shop's own markdown history, or without one, 25% off doubling the usual pace. */
export function salesRates(b: Batch, days: number) {
  if (b.salesPerDay?.length === STEPS.length) return b.salesPerDay;
  const base = b.expectedSalesBeforeExpiry / Math.max(1, days);
  return STEPS.map(p => base * (1 + p / 25));
}
/** Extra units a markdown should sell before expiry. Cuts deeper than 25% use the 25% rate: there is no history beyond it. */
export function markdownLift(b: Batch, pct: number, days: number) {
  const rates = salesRates(b, days);
  return Math.max(0, Math.round((rates[STEPS.filter(s => s <= pct).length - 1] - rates[0]) * days));
}
/** Deepest markdown, in 5% steps up to 25%, that still sells at or above cost; 0 when even 5% off is below cost. */
export const safeDiscount = (b: Batch) => [25, 20, 15, 10, 5].find(p => discountedPrice(b.price, p) >= b.costPrice) ?? 0;
/** Units a markdown has to sell: everything at risk, less what a nearby shop's request takes. */
const markdownTarget = (b: Batch, request?: { quantity: number }) => atRisk(b) - (request && request.quantity <= atRisk(b) ? request.quantity : 0);
/** Smallest step expected to sell every unit the markdown has to sell before expiry; null when even 25% off falls short. */
export const neededDiscount = (b: Batch, days: number, request?: { quantity: number }) =>
  STEPS.slice(1).find(p => markdownLift(b, p, days) >= markdownTarget(b, request)) ?? null;
/**
 * The markdown ShodAI suggests: the smallest cut that clears the stock if it stays at or above cost,
 * otherwise the deepest cut that does. Only when every step is below cost does it suggest the cut that clears.
 */
export function suggestedDiscount(b: Batch, days: number, request?: { quantity: number }) {
  const need = neededDiscount(b, days, request);
  const safe = safeDiscount(b);
  return need !== null && need <= safe ? need : safe || need || SUGGESTED_DISCOUNT;
}

/** Last day a supplier takes this batch back: undefined when no policy covers it, null when there is no cutoff. */
export function returnBy(b: Batch, supplier: Supplier | undefined) {
  const cutoff = supplier?.returnCutoffs[b.productId];
  return cutoff == null ? cutoff : new Date(Date.parse(b.expiresOn) - cutoff * 86_400_000).toISOString().slice(0, 10);
}

export type RescueKind = 'transfer' | 'return' | 'freshdeal';
/** Why a route cannot be used: no nearby shop asked, the ask is bigger than the spare stock, no return policy covers it, or too little shelf life is left to return it. */
export type RescueBlock = 'no-request' | 'short' | 'no-policy' | 'window-closed';
export type RescueOption = { kind: RescueKind; unitValue: number; cap: number; block: RescueBlock | null; units: number };

/**
 * All three recovery routes for a batch, with the units ShodAI recommends on each.
 * Only routes paying at or above cost are recommended, plus a supplier return (a credit note below cost beats losing it all). A shop's request goes first, because it is filled whole or not at all;
 * then the best value per unit (on a tie, capped routes first). The owner can still choose any open route.
 * Units no route at or above cost can take are reported as unsold.
 */
export function rescueOptions(
  b: Batch,
  supplier: Supplier | undefined,
  request: { quantity: number } | undefined,
  days: number,
  discount = suggestedDiscount(b, days, request),
) {
  const risk = atRisk(b);
  const cutoff = supplier?.returnCutoffs[b.productId];
  const covered = !!supplier && cutoff !== undefined;
  const late = cutoff != null && days < cutoff;
  const options: RescueOption[] = [
    { kind: 'transfer', unitValue: transferPrice(b), cap: request?.quantity ?? 0, block: !request ? 'no-request' : request.quantity > risk ? 'short' : null, units: 0 },
    { kind: 'return', unitValue: covered ? Math.round(b.costPrice * supplier.returnCredit) : 0, cap: risk, block: !covered ? 'no-policy' : late ? 'window-closed' : null, units: 0 },
    { kind: 'freshdeal', unitValue: discountedPrice(b.price, discount), cap: Math.min(risk, markdownLift(b, discount, days)), block: null, units: 0 },
  ];
  const ranked = options.filter(o => !o.block && (o.kind === 'return' || o.unitValue >= b.costPrice))
    .sort((x, y) => Number(y.kind === 'transfer') - Number(x.kind === 'transfer') || y.unitValue - x.unitValue || x.cap - y.cap);
  let left = risk;
  for (const o of ranked) { o.units = Math.min(left, o.cap); left -= o.units; }
  return { options, discount, needed: neededDiscount(b, days, request), unsold: left, plan: ranked.filter(o => o.units > 0) };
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

/** Bangladeshi national ID: 10 (smart card), 13 or 17 digits. */
export const isNid = (v: string) => /^(\d{10}|\d{13}|\d{17})$/.test(v.replace(/[\s-]/g, ''));

/** First problem with an account's details, or null. Shop owners must say which shop and where it is. */
export function accountError(a: Account): string | null {
  if (!a.name.trim()) return 'Add your name.';
  if (a.phone && !isBdMobile(a.phone)) return 'Use an 11-digit mobile number, for example 01712-345678.';
  if (a.role === 'rider') {
    if (!a.phone) return 'Add a mobile number shops and shoppers can call.';
    if (!a.rider || !isNid(a.rider.nid)) return 'Use your 10, 13 or 17-digit NID number.';
    if (!a.rider.vehicle) return 'Choose the vehicle you deliver on.';
    return null;
  }
  if (a.role !== 'retailer') return null;
  if (!a.phone) return 'Add a mobile number shoppers and shops can reach.';
  const s = a.shop;
  if (!s?.name.trim()) return 'Add your shop’s name.';
  if (!s.area.trim()) return 'Add the area your shop is in.';
  if (!s.address.trim()) return 'Add the shop’s street address.';
  if (!s.hours.trim()) return 'Add your opening hours.';
  if (!s.licence.trim()) return 'Add your trade licence number.';
  return null;
}
