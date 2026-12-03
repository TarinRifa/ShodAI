'use client';

import { useState } from 'react';
import { Empty, PageHead, Tile } from '@/components/ui';
import { atRisk, daysBetween, discountedPrice, formatDate, money } from '@/lib/logic';
import { DEMO_TODAY, OWN_SHOP_ID, otherDeals, shops } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { RescueDeal } from '@/lib/types';

const kinds = { all: 'All deals', freshdeal: 'FreshDeal markdowns', 'cancelled-order': 'Cancelled orders' } as const;

export default function Deals() {
  const { batches, products, offers, addDeal, dealLines, notify } = useDemo();
  const [kind, setKind] = useState<keyof typeof kinds>('all');

  // Markdowns the shop owner published in this browser, plus sample deals from other shops.
  const published: RescueDeal[] = batches
    .filter(b => offers[b.id]?.published !== undefined && daysBetween(DEMO_TODAY, b.expiresOn) >= 0 && b.qty > 0)
    .map(b => ({ id: `own-${b.id}`, kind: 'freshdeal', productId: b.productId, shopId: OWN_SHOP_ID, price: discountedPrice(b.price, offers[b.id].published!), regular: b.price, qty: atRisk(b) || b.qty, note: `${offers[b.id].published}% off, near expiry`, expiresOn: b.expiresOn }));
  const deals = [...published, ...otherDeals].filter(d => kind === 'all' || d.kind === kind).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));

  return (
    <>
      <PageHead title="Rescue deals" sub="Good food that would otherwise go to waste, priced to move. The expiry date is always printed on the deal." />
      <div className="tabs mb-8" role="group" aria-label="Deal type">
        {(Object.keys(kinds) as (keyof typeof kinds)[]).map(k => <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{kinds[k]}</button>)}
      </div>
      {deals.length === 0 ? <Empty title="No deals of this kind right now." /> : (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6 p-0">
          {deals.map(d => {
            const p = products.find(x => x.id === d.productId)!;
            const shop = shops.find(s => s.id === d.shopId)!;
            const days = daysBetween(DEMO_TODAY, d.expiresOn);
            const inBasket = dealLines.find(l => l.dealId === d.id)?.qty ?? 0;
            const pct = Math.round((1 - d.price / d.regular) * 100);
            return (
              <li key={d.id} className="diecut grid content-start gap-3 p-3">
                <div className="relative">
                  <Tile product={p} />
                  <span className="markdown markdown--stuck" style={{ top: 10, right: 10 }}>{pct}%<small>off</small></span>
                </div>
                <div className="px-1">
                  <p className="font-extrabold">{p.name}, {p.pack}</p>
                  <p className="text-sm">{shop.name}, {shop.distanceKm} km</p>
                </div>
                <p className="num px-1 text-lg font-extrabold">{money(d.price)} <del className="muted text-sm font-semibold">{money(d.regular)}</del></p>
                <div className="flex flex-wrap gap-1 px-1">
                  <span className={`tag ${days <= 2 ? 'fill-pink' : ''}`}>Expires {formatDate(d.expiresOn)}{days === 0 ? ', today' : days === 1 ? ', tomorrow' : ''}</span>
                  {d.kind === 'cancelled-order' && <span className="tag fill-lime">Cancelled order</span>}
                </div>
                <p className="muted px-1 text-sm">{d.note}. {d.qty} left.</p>
                <div className="flex items-center justify-between gap-2 px-1 pb-1">
                  <span className="text-xs font-bold">{inBasket ? `${inBasket} in basket` : ''}</span>
                  <button type="button" className="btn btn--ink" disabled={inBasket >= d.qty} onClick={() => { addDeal({ dealId: d.id, productId: d.productId, shopId: d.shopId, price: d.price }, d.qty); notify(`${p.name} deal added. Pick up at ${shop.name}.`); }}>{inBasket >= d.qty ? 'All taken' : 'Reserve one'}</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="demo-note mt-6">Nabil Store’s deals appear here when the shop owner publishes them in FreshDeal (same browser). The others are sample deals.</p>
    </>
  );
}
