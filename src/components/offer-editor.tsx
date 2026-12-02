'use client';

import { useState } from 'react';
import { Check, Sparkles, Tag } from 'lucide-react';
import { money, type Product } from '@/data/demo';

export type FreshDealOffer = { draft?: number; published?: number };
export type FreshDealOffers = Record<number, FreshDealOffer>;
export const offerStorageKey = 'retail360.demo.fresh-deals';
export const rescueProductIds = [2, 3, 8, 1];
export const suggestedDiscount = 20;

function isDiscount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 90;
}

export function readFreshDealOffers(): FreshDealOffers {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(offerStorageKey) ?? '{}');
    if (!saved || typeof saved !== 'object') return {};
    const offers: FreshDealOffers = {};
    for (const id of rescueProductIds) {
      const offer: unknown = (saved as Record<number, unknown>)[id];
      if (!offer || typeof offer !== 'object') continue;
      const { draft, published } = offer as FreshDealOffer;
      if (isDiscount(draft) || isDiscount(published)) {
        offers[id] = { draft: isDiscount(draft) ? draft : undefined, published: isDiscount(published) ? published : undefined };
      }
    }
    return offers;
  } catch {
    return {};
  }
}

export function discountedPrice(price: number, discount: number) {
  return Math.round(price * (100 - discount)) / 100;
}

export function OfferEditor({ product, offer, onSave }: {
  product: Product;
  offer?: FreshDealOffer;
  onSave: (offer: FreshDealOffer, published: boolean) => void;
}) {
  const [input, setInput] = useState(String(offer?.draft ?? offer?.published ?? suggestedDiscount));
  const discount = Number(input);
  const valid = isDiscount(discount);
  const price = valid ? discountedPrice(product.price, discount) : null;

  return (
    <form className="form freshdeal-editor" onSubmit={event => {
      event.preventDefault();
      if (valid) onSave({ published: discount }, true);
    }}>
      <div className="offer-product-row">
        <span className="icon-tile sage"><Tag size={19} /></span>
        <div><b>{product.name}</b><p>{product.stock} available · {product.expiry} remaining</p></div>
        <strong>{money(product.price)} / {product.unit}</strong>
      </div>
      <div className="suggestion offer-suggestion">
        <Sparkles size={18} />
        <div><b>Demo recommendation · {suggestedDiscount}% off</b><p>This sample batch expires in {product.expiry}. A markdown may help it sell sooner.</p></div>
      </div>
      <label>
        Your discount (%)
        <input type="number" name="discount" min={1} max={90} step={1} required value={input} onChange={event => setInput(event.target.value)} aria-describedby="discount-help" />
      </label>
      <div className="offer-presets" aria-label="Discount presets" role="group">
        {[10, 15, 20, 25].map(value => (
          <button type="button" key={value} aria-pressed={discount === value} className="button secondary compact" onClick={() => setInput(String(value))}>{value}%</button>
        ))}
      </div>
      <div className="offer-preview" aria-live="polite">
        <div><span>Customer price</span><strong>{price === null ? '—' : `${money(price)} / ${product.unit}`}</strong></div>
        <div><span>Regular price</span><del>{money(product.price)}</del></div>
      </div>
      <p id="discount-help">{valid ? 'Approve to show this price in customer FreshDeal in this browser.' : 'Enter a whole number from 1 to 90.'}</p>
      {offer?.published !== undefined && <p>Currently published at {offer.published}% off.</p>}
      <div className="offer-editor-actions">
        <button className="button secondary" type="button" disabled={!valid} onClick={() => onSave({ ...offer, draft: discount }, false)}>Save draft</button>
        <button className="button" type="submit" disabled={!valid}><Check size={16} /> Approve &amp; publish demo</button>
      </div>
    </form>
  );
}
