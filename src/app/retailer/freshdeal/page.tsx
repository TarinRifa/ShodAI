'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { OfferEditor } from '@/components/offer-editor';
import { Dialog, PageHead, ReturnNote, Tile } from '@/components/ui';
import { atRisk, daysBetween, discountedPrice, formatDate, money, suggestedDiscount } from '@/lib/logic';
import { DEMO_TODAY, requestsNearShop } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Batch, OfferState } from '@/lib/types';

function status(suggested: number, o?: OfferState) {
  if (o?.published !== undefined && o.draft !== undefined) return `Live at ${o.published}%, draft ${o.draft}%`;
  if (o?.published !== undefined) return `Live at ${o.published}% off`;
  if (o?.draft !== undefined) return `Draft, ${o.draft}% off`;
  return `Suggested ${suggested}% off`;
}

export default function FreshDeal() {
  const { t, language } = useLanguage();
  const { account, batches, products, offers, saveOffer, notify } = useDemo();
  const requests = requestsNearShop(account);
  const suggest = (b: Batch) => suggestedDiscount(b, daysBetween(DEMO_TODAY, b.expiresOn), requests.find(r => r.productId === b.productId));
  const [editId, setEditId] = useState<string | null>(null);
  const list = batches.filter(b => atRisk(b) > 0 || offers[b.id]).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  const editing = list.find(b => b.id === editId);
  const live = list.filter(b => offers[b.id]?.published !== undefined).length;

  return (
    <>
      <PageHead title={t("FreshDeal")} sub={t("Markdowns on near-expiry and surplus stock, packaged goods included. Expiry is always shown to shoppers; expired food is never listed.")}>
        <span className="tag tone-leaf">{live} live</span>
      </PageHead>
      <ul className="stagger m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6 p-0">
        {list.map(b => {
          const p = products.find(x => x.id === b.productId)!;
          const o = offers[b.id];
          const pct = o?.published ?? o?.draft ?? suggest(b);
          const days = daysBetween(DEMO_TODAY, b.expiresOn);
          return (
            <li key={b.id} className="card grid content-start gap-3 p-3">
              <div className="relative">
                <Tile product={p} />
                {o?.published !== undefined && <span className="markdown" style={{ top: 10, right: 10 }}>{o.published}%<small>{t("off")}</small></span>}
              </div>
              <div className="px-1">
                <p className="font-semibold">{t(p.name)}, {p.pack}</p>
                <p className="muted text-sm">{atRisk(b)} of {b.qty} at risk. Expires {formatDate(b.expiresOn)}{days <= 2 ? ', soon' : ''}.</p>
                {discountedPrice(b.price, pct) < b.costPrice && <p className="text-sm font-semibold">{language === 'bn' ? `খরচের চেয়ে প্রতিটিতে ${money(b.costPrice - discountedPrice(b.price, pct))} কম।` : `${money(b.costPrice - discountedPrice(b.price, pct))} below cost each.`}</p>}
                <ReturnNote batch={b} />
              </div>
              <p className="num px-1 text-lg font-semibold">{money(discountedPrice(b.price, pct))} <del className="muted text-sm font-semibold">{money(b.price)}</del></p>
              <div className="flex items-center justify-between gap-2 px-1 pb-1">
                <span className={`tag ${o?.published !== undefined ? 'tone-accent' : ''}`}>{t(status(pct, o))}</span>
                <button type="button" className="btn btn--dark" onClick={() => setEditId(b.id)}>{o ? t('Edit') : t('Review')}</button>
              </div>
            </li>
          );
        })}
      </ul>
      <Dialog open={!!editing} onClose={() => setEditId(null)} title={t("FreshDeal markdown")}>
        {editing && <OfferEditor key={editing.id} product={products.find(p => p.id === editing.productId)!} batch={editing} offer={offers[editing.id]} suggested={suggest(editing)} onSave={(next, published) => {
          saveOffer(editing.id, next);
          setEditId(null);
          notify(published ? `Published at ${next.published}% off. Shoppers see it under Rescue deals.` : 'Draft saved. Shoppers cannot see it yet.');
        }} />}
      </Dialog>
    </>
  );
}
