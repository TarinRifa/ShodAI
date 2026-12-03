'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { OfferEditor } from '@/components/offer-editor';
import { Dialog, PageHead, Tile } from '@/components/ui';
import { atRisk, daysBetween, discountedPrice, formatDate, money, rescuePlan, SUGGESTED_DISCOUNT, type RescueStep } from '@/lib/logic';
import { DEMO_TODAY, nearbyRequests, shops, suppliers } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

const label = { transfer: 'StockBridge transfer', return: 'Supplier return', freshdeal: 'FreshDeal markdown' } as const;

export default function Rescue() {
  const { batches, products, offers, saveOffer, drafts, draft, notify } = useDemo();
  const risky = batches.filter(b => atRisk(b) > 0).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  const [selectedId, setSelectedId] = useState(risky[0]?.id);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (risky.some(b => b.id === id)) setSelectedId(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const batch = risky.find(b => b.id === selectedId) ?? risky[0];
  if (!batch) return <PageHead title="Nothing at risk today." sub="Every batch is expected to sell before its date." />;

  const product = products.find(p => p.id === batch.productId)!;
  const supplier = suppliers.find(s => s.id === product.supplierId);
  const req = nearbyRequests.find(r => r.productId === batch.productId);
  const reqShop = req && shops.find(s => s.id === req.shopId)!;
  const offer = offers[batch.id];
  const pct = offer?.published ?? offer?.draft ?? SUGGESTED_DISCOUNT;
  const plan = rescuePlan(batch, supplier, req && { quantity: req.quantity, shopName: reqShop!.name }, pct);
  const risk = atRisk(batch);
  const recovered = plan.reduce((t, s) => t + s.value, 0);
  const days = daysBetween(DEMO_TODAY, batch.expiresOn);
  const dealUnits = plan.find(s => s.kind === 'freshdeal')?.units ?? 0;

  function approve(step: RescueStep) {
    if (step.kind === 'freshdeal') { setEditing(true); return; }
    draft(`${step.kind}:${batch.id}`);
    notify(step.kind === 'transfer' ? `Transfer of ${step.units} drafted for ${reqShop?.name}. Track it in StockBridge. Nothing was sent.` : `Return request for ${step.units} drafted to ${supplier?.name}. Nothing was sent.`);
  }
  const done = (step: RescueStep) => step.kind === 'freshdeal' ? offer?.published !== undefined : !!drafts[`${step.kind}:${batch.id}`];

  return (
    <>
      <PageHead title="Retail Rescue" sub="Each batch that will not sell in time, what it is worth, and the best way to recover it. You approve every move." />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <nav aria-label="Batches at risk">
          <ul className="m-0 grid list-none gap-2 p-0">
            {risky.map(b => {
              const p = products.find(x => x.id === b.productId)!;
              const d = daysBetween(DEMO_TODAY, b.expiresOn);
              const on = b.id === batch.id;
              return (
                <li key={b.id}>
                  <button type="button" onClick={() => { setSelectedId(b.id); history.replaceState(null, '', `#${b.id}`); }} aria-current={on ? 'true' : undefined}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 border-ink p-2 text-left transition-colors ${on ? 'fill-ink' : 'fill-white'}`}>
                    <Tile product={p} small />
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{p.name}</span>
                      <span className="block text-sm">{atRisk(b)} at risk, {d === 1 ? 'expires tomorrow' : `${d} days left`}</span>
                    </span>
                    {offers[b.id]?.published !== undefined && <span className="tag fill-pink">{offers[b.id].published}% off</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <article className="grid content-start gap-6" aria-labelledby="batch-title">
          <div className="diecut grid gap-6 p-5 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
            <div className="relative">
              <Tile product={product} />
              {offer?.published !== undefined && <span key={offer.published} className="markdown markdown--stuck" style={{ top: -14, right: -10 }}>{offer.published}%<small>off</small></span>}
            </div>
            <div className="grid content-start gap-4">
              <div>
                <h2 id="batch-title" className="section-title text-2xl">{product.name}, {product.pack}</h2>
                <p className="muted text-sm">Received {formatDate(batch.receivedOn)}, expires {formatDate(batch.expiresOn)}. Supplier: {supplier?.name}.</p>
              </div>
              <p className="num flex flex-wrap items-baseline gap-x-3 gap-y-1 text-lg" aria-label={`${batch.qty} in batch minus ${batch.expectedSalesBeforeExpiry} expected sales equals ${risk} at risk`}>
                <span><strong className="text-3xl">{batch.qty}</strong> in batch</span><span aria-hidden="true">−</span>
                <span><strong className="text-3xl">{batch.expectedSalesBeforeExpiry}</strong> expected to sell</span><span aria-hidden="true">=</span>
                <span className="tag fill-pink text-base">{risk} at risk</span>
              </p>
              <p className="text-sm">Without action: {money(risk * batch.costPrice)} of stock at cost goes to waste {days === 1 ? 'tomorrow' : `in ${days} days`}.</p>
            </div>
          </div>

          <section aria-labelledby="plan-title">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <h3 id="plan-title" className="section-title">Suggested plan, best value per unit first</h3>
              <p className="num text-lg font-extrabold">Recovers {money(recovered)}</p>
            </div>
            <ol className="m-0 grid list-none gap-3 p-0">
              {plan.map((s, i) => (
                <li key={s.kind} className="panel grid items-center gap-3 md:grid-cols-[2rem_minmax(0,1fr)_auto_auto]">
                  <span className="grid h-8 w-8 place-items-center rounded-full fill-lime font-extrabold" aria-hidden="true">{i + 1}</span>
                  <div>
                    <p className="font-bold">{label[s.kind]}: {s.units} units</p>
                    <p className="muted text-sm">{s.detail}. {money(s.unitValue)} each.</p>
                  </div>
                  <p className="num font-extrabold">{money(s.value)}</p>
                  {done(s)
                    ? <span className="tag fill-lime"><Check size={14} aria-hidden="true" />{s.kind === 'freshdeal' ? 'Published' : 'Drafted'}</span>
                    : <button type="button" className="btn btn--ink" onClick={() => approve(s)}>{s.kind === 'freshdeal' ? 'Set markdown' : 'Approve'}</button>}
                </li>
              ))}
            </ol>
            {supplier && !supplier.returnPolicy && <p className="demo-note mt-3">No return policy from {supplier.name} is on file, so a supplier return is not offered.</p>}
            {dealUnits > 0 && <p className="mt-3 text-sm">Shoppers would save {money(dealUnits * (batch.price - discountedPrice(batch.price, pct)))} on the markdown units.</p>}
            <p className="demo-note mt-2">Illustrative plan on sample data. Assumes every unit offered sells or is accepted; excludes transport and fees.</p>
          </section>
        </article>
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title="FreshDeal markdown">
        <OfferEditor key={batch.id} product={product} batch={batch} offer={offer} onSave={(next, published) => {
          saveOffer(batch.id, next);
          setEditing(false);
          notify(published ? `${product.name} is listed for shoppers at ${next.published}% off.` : 'Draft saved. Shoppers cannot see it yet.');
        }} />
      </Dialog>
    </>
  );
}
