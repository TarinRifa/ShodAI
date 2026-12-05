'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { daysBetween, discountedPrice, formatDate, isDiscount, money } from '@/lib/logic';
import { DEMO_TODAY } from '@/lib/mock-data';
import type { Batch, OfferState, Product } from '@/lib/types';

/** Set a FreshDeal markdown. Save keeps it private; publish lists it for shoppers in this browser. */
export function OfferEditor({ product, batch, offer, suggested, onSave }: {
  product: Product;
  batch: Batch;
  offer?: OfferState;
  /** The markdown ShodAI suggests for this batch. */
  suggested: number;
  onSave: (next: OfferState, published: boolean) => void;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(String(offer?.draft ?? offer?.published ?? suggested));
  const pct = Number(input);
  const valid = isDiscount(pct);
  const expired = daysBetween(DEMO_TODAY, batch.expiresOn) < 0;
  const price = valid ? discountedPrice(batch.price, pct) : null;

  return (
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (valid && !expired) onSave({ published: pct }, true); }}>
      <p><strong>{t(product.name)}, {product.pack}</strong>. {batch.qty} in this batch, expires {formatDate(batch.expiresOn)}. Regular price {money(batch.price)}.</p>
      {expired && <p className="error-text">{t("This batch has expired. Expired food is never listed.")}</p>}
      <label className="field">{t("Markdown, percent off")}
        <input className="input" type="number" inputMode="numeric" min={1} max={90} step={1} value={input} onChange={e => setInput(e.target.value)} aria-describedby="pct-help" />
        <small id="pct-help">{valid ? `Shoppers pay ${money(price!)} instead of ${money(batch.price)}. Cost price is ${money(batch.costPrice)}.` : 'A whole number from 1 to 90.'}</small>
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("Quick picks")}>
        {[10, 20, 25, 30, 40].map(v => <button key={v} type="button" className="chip" aria-pressed={pct === v} onClick={() => setInput(String(v))}>{v}%</button>)}
      </div>
      {valid && price! < batch.costPrice && <p className="text-sm">{t("Below cost. Still better than the bin, but check StockBridge first.")}</p>}
      {offer?.published !== undefined && <p className="text-sm">Live now at {offer.published}% off.</p>}
      <div className="flex flex-wrap gap-2 pt-2">
        <button type="submit" className="btn btn--primary" disabled={!valid || expired}>{t("Approve and publish")}</button>
        <button type="button" className="btn" disabled={!valid} onClick={() => onSave({ ...offer, draft: pct }, false)}>{t("Save as draft")}</button>
      </div>
      <p className="note">{t("Publishing lists the deal for shoppers nearby, with its expiry date.")}</p>
    </form>
  );
}
