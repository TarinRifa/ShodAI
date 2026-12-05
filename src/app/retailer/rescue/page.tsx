'use client';

import { useLanguage } from '@/components/language';

import { useEffect, useState } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { OfferEditor } from '@/components/offer-editor';
import { Dialog, PageHead, Tile } from '@/components/ui';
import { atRisk, daysBetween, discountedPrice, formatDate, markdownLift, money, rescueOptions, salesRates, STEPS, type RescueOption } from '@/lib/logic';
import { DEMO_TODAY, requestsNearShop } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

const label = {
  transfer: { en: 'StockBridge transfer', bn: 'স্টকব্রিজে অন্য দোকানে' },
  return: { en: 'Supplier return', bn: 'সরবরাহকারীকে ফেরত' },
  freshdeal: { en: 'FreshDeal markdown', bn: 'ফ্রেশডিলে ছাড়' },
} as const;

export default function Rescue() {
  const { t, language } = useLanguage();
  const { account, batches, products, offers, saveOffer, drafts, draft, transferDrafts, saveTransfer, notify, supplierOf } = useDemo();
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
  const supplier = supplierOf(product.id);
  const req = requestsNearShop(account).find(r => r.productId === batch.productId);
  const transferId = req && `${batch.id}:${req.id}`;
  const offer = offers[batch.id];
  const bn = language === 'bn';
  const risk = atRisk(batch);
  const days = daysBetween(DEMO_TODAY, batch.expiresOn);
  const { options, discount: pct, needed, unsold, plan } = rescueOptions(batch, supplier, req, days, offer?.published ?? offer?.draft);
  const recovered = plan.reduce((t, o) => t + o.units * o.unitValue, 0);
  const gain = plan.reduce((t, o) => t + o.units * (o.unitValue - batch.costPrice), 0);
  const dealUnits = plan.find(o => o.kind === 'freshdeal')?.units ?? 0;
  // Recommended first, then open routes the owner may still pick, then blocked ones.
  const ordered = [...plan, ...options.filter(o => !o.block && !o.units), ...options.filter(o => o.block)];

  const say = (o: RescueOption) => ({
    transfer: bn ? `${req?.shop.name}-কে ${o.units}টি পাঠান` : `send ${o.units} to ${req?.shop.name}`,
    return: bn ? `${supplier?.name}-কে ${o.units}টি ফেরত দিন` : `return ${o.units} to ${supplier?.name}`,
    freshdeal: bn ? `${o.units}টি ${pct}% ছাড়ে ফ্রেশডিলে দিন` : `put ${o.units} on FreshDeal at ${pct}% off`,
  })[o.kind];
  const advice = plan.map(say);
  const adviceText = bn ? advice.join(', ') + '।'
    : (advice.length > 1 ? `${advice.slice(0, -1).join(', ')} and ${advice.at(-1)}` : advice[0] ?? '').replace(/^./, c => c.toUpperCase()) + '.';

  function reason(o: RescueOption) {
    if (o.block === 'no-request') return bn ? 'আশপাশের কোনো দোকান এই পণ্য চায়নি।' : 'No nearby shop has asked for this product.';
    if (o.block === 'short') return bn ? `${req?.shop.name} ${req?.quantity}টি চেয়েছে, কিন্তু বাড়তি আছে মাত্র ${risk}টি। পুরোটা দেওয়া যাবে না।` : `${req?.shop.name} asked for ${req?.quantity}, but only ${risk} are spare, so the request cannot be filled.`;
    if (o.block === 'no-policy') return bn ? 'এই সরবরাহকারীর ফেরতের কোনো শর্ত দেওয়া নেই।' : 'No return terms on file for this supplier.';
    if (o.block === 'window-closed') return bn ? `${supplier?.name} মেয়াদের অন্তত ${supplier?.returnCutoffs[batch.productId]} দিন বাকি থাকতে ফেরত নেয়। এই ব্যাচে বাকি ${days} দিন, তাই ফেরতের সময় পেরিয়ে গেছে।` : `${supplier?.name} takes it back only while ${supplier?.returnCutoffs[batch.productId]} days of shelf life are left. This batch has ${days}, so the return window has closed.`;
    if (o.kind === 'transfer') return bn ? `${req?.shop.name} ${req?.quantity}টি চেয়েছে, ${req?.distance.toFixed(1)} কিমি দূরে।` : `${req?.shop.name} asked for ${req?.quantity}, ${req?.distance.toFixed(1)} km away.`;
    if (o.kind === 'return' && supplier?.returnCredit === 1) return bn ? `${supplier.name} অবিক্রিত পণ্য ফেরত নিয়ে বিনা খরচে নতুন পণ্য দেয়, তাই পুরো খরচ উঠে আসে।` : `${supplier.name} takes unsold stock back and replaces it with fresh stock at no charge, so the full cost comes back.`;
    if (o.kind === 'return') return bn ? `${supplier?.name} না খোলা পণ্য ফেরত নিয়ে খরচের ${Math.round((supplier?.returnCredit ?? 0) * 100)}%-এর ক্রেডিট নোট দেয়। ছাড়ে খরচ না উঠলে এটা পুরো লোকসানের চেয়ে ভালো।` : `${supplier?.name} takes unopened stock back for a credit note worth ${Math.round((supplier?.returnCredit ?? 0) * 100)}% of cost. Better than losing it all where a markdown would go below cost.`;
    const lift = markdownLift(batch, pct, days);
    const target = risk - (options[0].block || !req ? 0 : req.quantity);
    if (o.unitValue < batch.costPrice) return bn ? `মার্জিন কম, তাই সামান্য ছাড়েও দাম খরচের নিচে নামে। ${pct}% ছাড়ে প্রায় ${lift}টি বিক্রি হবে, প্রতিটিতে ${money(batch.costPrice - o.unitValue)} লোকসান।` : `The margin is thin, so even a small cut goes below cost. At ${pct}% off about ${lift} should sell, losing ${money(batch.costPrice - o.unitValue)} on each.`;
    if (lift === 0) return bn ? `খরচের ওপরে থাকা সবচেয়ে বড় ছাড় ${pct}%, কিন্তু তাতে বিক্রি বাড়বে না বলে ধারণা।${needed !== null ? ` সব ${target}টি বিক্রি করতে ${needed}% ছাড় লাগবে।` : ''}` : `${pct}% off is the deepest cut that stays above cost, but it is not expected to sell any more.${needed !== null ? ` Selling all ${target} would take ${needed}% off.` : ''}`;
    if (needed !== null && needed > pct) return bn ? `সব ${target}টি বিক্রি করতে ${needed}% ছাড় লাগবে, যা খরচের নিচে। খরচের ওপরে থাকা সবচেয়ে বড় ছাড় ${pct}%, এতে প্রায় ${lift}টি বিক্রি হবে।` : `Selling all ${target} would take ${needed}% off, which is below cost. ${pct}% is the deepest cut that stays above cost and should sell about ${lift}.`;
    if (needed === null) return bn ? `২৫% ছাড়েও সব ${target}টি বিক্রি হবে না। ${pct}% ছাড়ে প্রায় ${lift}টি বিক্রি হবে।` : `Even 25% off would not sell all ${target}. At ${pct}% off about ${lift} should sell.`;
    if (needed === pct) return bn ? `${formatDate(batch.expiresOn)}-এর আগে সব ${target}টি বিক্রি করতে এটাই সবচেয়ে কম ছাড়।` : `${pct}% off is the smallest cut that should sell all ${target} before ${formatDate(batch.expiresOn)}.`;
    return bn ? `${pct}% ছাড়ে মেয়াদের আগে আরও প্রায় ${lift}টি বিক্রি হবে বলে ধারণা।` : `At ${pct}% off, about ${lift} more should sell before ${formatDate(batch.expiresOn)}.`;
  }
  function worth(o: RescueOption) {
    const m = o.unitValue - batch.costPrice;
    if (bn) return `প্রতিটি ${money(o.unitValue)}, ${m === 0 ? 'খরচের সমান' : `খরচের চেয়ে ${money(Math.abs(m))} ${m > 0 ? 'বেশি' : 'কম'}`}`;
    return `${money(o.unitValue)} each, ${m === 0 ? 'at cost' : `${money(Math.abs(m))} ${m > 0 ? 'above' : 'below'} cost`}`;
  }
  function status(o: RescueOption) {
    if (o.block) return { tone: '', text: bn ? 'অযোগ্য' : 'Ineligible' };
    if (o.units) return { tone: 'tone-leaf', text: bn ? `সুপারিশ · ${o.units}টি` : `Recommended · ${o.units}` };
    if (o.unitValue < batch.costPrice) return { tone: 'tone-accent', text: bn ? 'খরচের নিচে' : 'Below cost' };
    return { tone: '', text: bn ? 'দরকার নেই' : 'Not needed' };
  }

  function approve(step: RescueOption) {
    if (step.kind === 'freshdeal') { setEditing(true); return; }
    if (step.kind === 'transfer' && req && transferId) {
      const saved = saveTransfer({ id: transferId, batchId: batch.id, shopId: req.shopId, productName: product.name, quantity: req.quantity, unitPrice: step.unitValue });
      notify(saved ? 'Transfer draft saved in StockBridge.' : 'Could not draft the transfer. Check available stock in StockBridge.');
      return;
    }
    draft(`return:${batch.id}`);
    notify('Return draft saved.');
  }
  function done(step: RescueOption) {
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

        <article key={batch.id} className="grid content-start gap-6" aria-labelledby="batch-title">
          <div className="card grid gap-6 p-5 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
            <div className="relative">
              <Tile product={product} />
              {offer?.published !== undefined && <span key={offer.published} className="markdown markdown--stuck" style={{ top: -14, right: -10 }}>{offer.published}%<small>{t("off")}</small></span>}
            </div>
            <div className="grid content-start gap-4">
              <div>
                <h2 id="batch-title" className="section-title text-2xl">{t(product.name)}, {product.pack}</h2>
                <p className="muted text-sm">{t("Received")} {formatDate(batch.receivedOn)}, {t('Expires')} {formatDate(batch.expiresOn)} · {language === 'bn' ? 'সরবরাহকারী' : 'Supplier'}: {supplier?.name ?? (language === 'bn' ? 'দেওয়া নেই' : 'not on file')}.</p>
              </div>
              <p className="num flex flex-wrap items-baseline gap-x-3 gap-y-1 text-lg" aria-label={`${batch.qty} in batch minus ${batch.expectedSalesBeforeExpiry} expected sales equals ${risk} {t('At risk')}`}>
                <span><strong className="text-3xl">{batch.qty}</strong> {t("in batch")}</span><span aria-hidden="true">−</span>
                <span><strong className="text-3xl">{batch.expectedSalesBeforeExpiry}</strong> {language === 'bn' ? 'টি বিক্রির সম্ভাবনা' : 'expected to sell'}</span><span aria-hidden="true">=</span>
                <span className="tag tone-accent text-base">{risk} at risk</span>
              </p>
              <p className="text-sm">{language === 'bn' ? `এখন ব্যবস্থা না নিলে ${days} দিনের মধ্যে ${money(risk * batch.costPrice)} মূল্যের পণ্য নষ্ট হতে পারে।` : `Without action: ${money(risk * batch.costPrice)} of stock at cost goes to waste ${days === 1 ? 'tomorrow' : `in ${days} days`}.`}</p>
            </div>
          </div>

          <section className="ai-pick" aria-labelledby="pick-title">
            <h3 id="pick-title" className="flex items-center gap-2 font-semibold"><Sparkles size={18} aria-hidden="true" />{bn ? 'ShodAI-এর সুপারিশ' : 'ShodAI recommends'}</h3>
            {plan.length ? <>
              <p className="mt-2 text-lg">{adviceText}</p>
              <p className="mt-1 text-sm">{bn
                ? `ফেরত আসবে ${money(recovered)}${gain > 0 ? `, খরচের চেয়ে ${money(gain)} বেশি` : gain < 0 ? `, খরচের চেয়ে ${money(-gain)} কম` : ', পুরো খরচ'}।`
                : `Recovers ${money(recovered)}${gain > 0 ? `, ${money(gain)} above cost` : gain < 0 ? `, ${money(-gain)} below cost` : ', the full cost'}.`}</p>
            </> : <p className="mt-2">{bn ? 'কোনো উপায়েই খরচ উঠছে না, তাই কিছু সুপারিশ করা হচ্ছে না। চাইলে নিচ থেকে নিজে বেছে নিন।' : 'No route covers cost for this batch, so nothing is recommended. You can still pick one below.'}</p>}
            {unsold > 0 && <p className="mt-1 text-sm">{bn
              ? `${unsold}টি সম্ভবত অবিক্রিত থাকবে, খরচ ধরে প্রায় ${money(unsold * batch.costPrice)} লোকসান। ${options[1].block === 'no-policy' ? 'এই সরবরাহকারীর ফেরতের কোনো শর্ত দেওয়া নেই।' : options[1].block === 'window-closed' ? `${supplier?.name}-এর কাছে ফেরতের সময় পেরিয়ে গেছে।` : ''}${needed !== null && discountedPrice(batch.price, needed) < batch.costPrice ? ` সব বিক্রি করতে প্রায় ${needed}% ছাড় লাগবে, প্রতিটিতে ${money(batch.costPrice - discountedPrice(batch.price, needed))} লোকসান। সিদ্ধান্ত আপনার।` : ''}`
              : `${unsold} will likely go unsold, about ${money(unsold * batch.costPrice)} lost at cost.${options[1].block === 'no-policy' ? ' No return terms on file for this supplier.' : options[1].block === 'window-closed' ? ` The return window with ${supplier?.name} has closed.` : ''}${needed !== null && discountedPrice(batch.price, needed) < batch.costPrice ? ` Selling them all would take about ${needed}% off, ${money(batch.costPrice - discountedPrice(batch.price, needed))} below cost each. Your call.` : ''}`}</p>}
          </section>

          <section aria-labelledby="plan-title">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <h3 id="plan-title" className="section-title">{bn ? 'আপনার উপায়, সিদ্ধান্ত আপনার' : 'Your options. The choice is yours.'}</h3>
              <p className="num text-lg font-semibold">{bn ? 'ফেরত আসতে পারে' : 'Recovers'} {money(recovered)}</p>
            </div>
            <ol className="stagger m-0 grid list-none gap-3 p-0">
              {ordered.map(o => {
                const st = status(o);
                const rank = plan.indexOf(o);
                return (
                  <li key={o.kind} className={`panel option grid items-center gap-3 md:grid-cols-[2rem_minmax(0,1fr)_auto] ${o.block ? 'option--locked' : ''}`} aria-disabled={o.block ? true : undefined}>
                    <span className={`grid h-8 w-8 place-items-center rounded-full font-semibold ${rank >= 0 ? 'tone-leaf' : 'border border-[var(--color-edge)]'}`} aria-hidden="true">{o.block ? <Lock size={14} /> : rank >= 0 ? rank + 1 : '–'}</span>
                    <div>
                      <p className="flex flex-wrap items-center gap-2 font-semibold">{label[o.kind][bn ? 'bn' : 'en']}<span className={`tag ${st.tone}`}>{st.text}</span></p>
                      {!o.block && <p className="num text-sm font-medium">{worth(o)}{o.units > 0 && <>, {bn ? 'মোট' : 'total'} {money(o.units * o.unitValue)}</>}</p>}
                      <p className="muted text-sm">{reason(o)}</p>
                      {o.kind === 'freshdeal' && batch.salesPerDay && <>
                        <p className="muted mt-2 text-xs">{bn ? 'এই পণ্যের আগের বিক্রি, দিনে' : 'Your past sales of this product, per day'}</p>
                        <ul className="num m-0 mt-1 flex list-none flex-wrap gap-1 p-0">{STEPS.map((s, i) => (
                          <li key={s} className={`tag ${s === pct ? 'tone-leaf' : ''}`}>{s ? (bn ? `${s}% ছাড়ে` : `${s}% off`) : (bn ? 'পুরো দামে' : 'Full price')} {+salesRates(batch, days)[i].toFixed(1)}</li>
                        ))}</ul>
                      </>}
                    </div>
                    {o.block ? null : done(o)
                      ? <span className="tag tone-leaf"><Check size={14} aria-hidden="true" />{o.kind === 'freshdeal' ? t('Published') : t('Drafted')}</span>
                      : <button type="button" className={`btn ${o.units ? 'btn--dark' : ''}`} onClick={() => approve(o)}>
                        {o.kind === 'freshdeal' ? t('Set markdown') : o.units ? t('Approve') : (bn ? 'তবুও বেছে নিন' : 'Choose anyway')}
                      </button>}
                  </li>
                );
              })}
            </ol>
            {dealUnits > 0 && <p className="mt-3 text-sm">{bn ? `ছাড়ে কিনলে ক্রেতাদের মোট সাশ্রয় ${money(dealUnits * (batch.price - discountedPrice(batch.price, pct)))}।` : `Shoppers would save ${money(dealUnits * (batch.price - discountedPrice(batch.price, pct)))} on the markdown units.`}</p>}
            <p className="note mt-2">{bn ? 'শুধু খরচের সমান বা বেশি দাম পাওয়া উপায় সুপারিশ করা হয়, আর সরবরাহকারীকে ফেরত (ক্রেডিট নোট খরচের কম হলেও)। পরিবহন খরচ ও ফি ধরা হয়নি।' : 'Only routes paying at or above cost are recommended, plus supplier returns (a credit note below cost still beats a loss). Transport and fees are not included.'}</p>
          </section>
        </article>
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title={t("FreshDeal markdown")}>
        <OfferEditor key={batch.id} product={product} batch={batch} offer={offer} suggested={pct} onSave={(next, published) => {
          saveOffer(batch.id, next);
          setEditing(false);
          notify(published ? `${product.name} is listed for shoppers at ${next.published}% off.` : 'Draft saved. Shoppers cannot see it yet.');
        }} />
      </Dialog>
    </>
  );
}
