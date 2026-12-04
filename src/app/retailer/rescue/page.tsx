'use client';

import { useLanguage } from '@/components/language';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { OfferEditor } from '@/components/offer-editor';
import { Dialog, PageHead, Tile } from '@/components/ui';
import { atRisk, daysBetween, discountedPrice, formatDate, money, rescuePlan, SUGGESTED_DISCOUNT, type RescueStep } from '@/lib/logic';
import { DEMO_TODAY, requestsNearShop, suppliers } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

const label = { transfer: 'StockBridge transfer', return: 'Supplier return', freshdeal: 'FreshDeal markdown' } as const;

export default function Rescue() {
  const { t, language } = useLanguage();
  const { account, batches, products, offers, saveOffer, drafts, draft, transferDrafts, saveTransfer, notify } = useDemo();
  const risky = batches.filter(b => atRisk(b) > 0).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  const [selectedId, setSelectedId] = useState(risky[0]?.id);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (risky.some(b => b.id === id)) setSelectedId(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const batch = risky.find(b => b.id === selectedId) ?? risky[0];
  if (!batch) return <PageHead title={t("Nothing at risk today.")} sub={t("Every batch is expected to sell before its date.")} />;

  const product = products.find(p => p.id === batch.productId)!;
  const supplier = suppliers.find(s => s.id === product.supplierId);
  const req = requestsNearShop(account).find(r => r.productId === batch.productId);
  const transferId = req && `${batch.id}:${req.id}`;
  const offer = offers[batch.id];
  const pct = offer?.published ?? offer?.draft ?? SUGGESTED_DISCOUNT;
  const plan = rescuePlan(batch, supplier, req && { quantity: req.quantity, shopName: req.shop.name }, pct);
  const risk = atRisk(batch);
  const recovered = plan.reduce((t, s) => t + s.value, 0);
  const days = daysBetween(DEMO_TODAY, batch.expiresOn);
  const dealUnits = plan.find(s => s.kind === 'freshdeal')?.units ?? 0;

  function approve(step: RescueStep) {
    if (step.kind === 'freshdeal') { setEditing(true); return; }
    if (step.kind === 'transfer' && req && transferId) {
      const saved = saveTransfer({ id: transferId, batchId: batch.id, shopId: req.shopId, productName: product.name, quantity: step.units, unitPrice: step.unitValue });
      notify(saved ? 'Transfer draft saved in StockBridge.' : 'Could not draft the transfer. Check available stock in StockBridge.');
      return;
    }
    draft(`return:${batch.id}`);
    notify('Return draft saved.');
  }
  function done(step: RescueStep) {
    if (step.kind === 'freshdeal') return offer?.published !== undefined;
    if (step.kind === 'transfer') return transferDrafts.some(row => row.id === transferId);
    return Boolean(drafts[`return:${batch.id}`]);
  }

  return (
    <>
      <PageHead title={t("Retail Rescue")} sub={t("Each batch that will not sell in time, what it is worth, and the best way to recover it. You approve every move.")} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <nav aria-label={t("Batches at risk")}>
          <ul className="stagger m-0 grid list-none gap-2 p-0">
            {risky.map(b => {
              const p = products.find(x => x.id === b.productId)!;
              const d = daysBetween(DEMO_TODAY, b.expiresOn);
              const on = b.id === batch.id;
              return (
                <li key={b.id}>
                  <button type="button" onClick={() => { setSelectedId(b.id); history.replaceState(null, '', `#${b.id}`); }} aria-current={on ? 'true' : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg border border-[var(--color-edge)] p-2 text-left shadow-xs transition-colors hover:border-[var(--color-faint)] ${on ? 'tone-dark' : 'tone-white'}`}>
                    <Tile product={p} small />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t(p.name)}</span>
                      <span className="block text-sm">{language === 'bn' ? `${atRisk(b)}টি ঝুঁকিতে, মেয়াদ আর ${d} দিন` : `${atRisk(b)} at risk, ${d === 1 ? 'expires tomorrow' : `${d} days left`}`}</span>
                    </span>
                    {offers[b.id]?.published !== undefined && <span className="tag tone-accent">{offers[b.id].published}% off</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <article className="grid content-start gap-6" aria-labelledby="batch-title">
          <div className="card grid gap-6 p-5 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
            <div className="relative">
              <Tile product={product} />
              {offer?.published !== undefined && <span key={offer.published} className="markdown markdown--stuck" style={{ top: -14, right: -10 }}>{offer.published}%<small>{t("off")}</small></span>}
            </div>
            <div className="grid content-start gap-4">
              <div>
                <h2 id="batch-title" className="section-title text-2xl">{t(product.name)}, {product.pack}</h2>
                <p className="muted text-sm">{t("Received")} {formatDate(batch.receivedOn)}, {t('Expires')} {formatDate(batch.expiresOn)} · {language === 'bn' ? 'সরবরাহকারী' : 'Supplier'}: {supplier?.name}.</p>
              </div>
              <p className="num flex flex-wrap items-baseline gap-x-3 gap-y-1 text-lg" aria-label={`${batch.qty} in batch minus ${batch.expectedSalesBeforeExpiry} expected sales equals ${risk} {t('At risk')}`}>
                <span><strong className="text-3xl">{batch.qty}</strong> {t("in batch")}</span><span aria-hidden="true">−</span>
                <span><strong className="text-3xl">{batch.expectedSalesBeforeExpiry}</strong> {language === 'bn' ? 'টি বিক্রির সম্ভাবনা' : 'expected to sell'}</span><span aria-hidden="true">=</span>
                <span className="tag tone-accent text-base">{risk} at risk</span>
              </p>
              <p className="text-sm">{language === 'bn' ? `এখন ব্যবস্থা না নিলে ${days} দিনের মধ্যে ${money(risk * batch.costPrice)} মূল্যের পণ্য নষ্ট হতে পারে।` : `Without action: ${money(risk * batch.costPrice)} of stock at cost goes to waste ${days === 1 ? 'tomorrow' : `in ${days} days`}.`}</p>
            </div>
          </div>

          <section aria-labelledby="plan-title">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <h3 id="plan-title" className="section-title">{t("Suggested plan, best value per unit first")}</h3>
              <p className="num text-lg font-semibold">{language === 'bn' ? 'ফেরত আসতে পারে' : 'Recovers'} {money(recovered)}</p>
            </div>
            <ol className="stagger m-0 grid list-none gap-3 p-0">
              {plan.map((s, i) => (
                <li key={s.kind} className="panel grid items-center gap-3 md:grid-cols-[2rem_minmax(0,1fr)_auto_auto]">
                  <span className="grid h-8 w-8 place-items-center rounded-full tone-leaf font-semibold" aria-hidden="true">{i + 1}</span>
                  <div>
                    <p className="font-semibold">{label[s.kind]}: {s.units} {t("units")}</p>
                    <p className="muted text-sm">{s.detail}. {money(s.unitValue)} each.</p>
                  </div>
                  <p className="num font-semibold">{money(s.value)}</p>
                  {done(s)
                    ? <span className="tag tone-leaf"><Check size={14} aria-hidden="true" />{s.kind === 'freshdeal' ? t('Published') : t('Drafted')}</span>
                    : <button type="button" className="btn btn--dark" onClick={() => approve(s)}>{s.kind === 'freshdeal' ? t('Set markdown') : t('Approve')}</button>}
                </li>
              ))}
            </ol>
            {supplier && !supplier.returnPolicy && <p className="note mt-3">{language === 'bn' ? `${supplier.name}-এর পণ্য ফেরতের কোনো শর্ত নথিতে নেই। তাই ফেরত পাঠানোর পরামর্শ দেওয়া হয়নি।` : `No return policy from ${supplier.name} is on file, so a supplier return is not offered.`}</p>}
            {dealUnits > 0 && <p className="mt-3 text-sm">{language === 'bn' ? `ছাড়ে কিনলে ক্রেতাদের মোট সাশ্রয় ${money(dealUnits * (batch.price - discountedPrice(batch.price, pct)))}।` : `Shoppers would save ${money(dealUnits * (batch.price - discountedPrice(batch.price, pct)))} on the markdown units.`}</p>}
            <p className="note mt-2">{language === 'bn' ? 'হিসাবে ধরা হয়েছে, সব পণ্য বিক্রি হবে বা অন্য দোকান নেবে। পরিবহন খরচ ও ফি বাদে।' : 'Assumes every unit offered sells or is accepted; excludes transport and fees.'}</p>
          </section>
        </article>
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title={t("FreshDeal markdown")}>
        <OfferEditor key={batch.id} product={product} batch={batch} offer={offer} onSave={(next, published) => {
          saveOffer(batch.id, next);
          setEditing(false);
          notify(published ? `${product.name} is listed for shoppers at ${next.published}% off.` : 'Draft saved. Shoppers cannot see it yet.');
        }} />
      </Dialog>
    </>
  );
}
