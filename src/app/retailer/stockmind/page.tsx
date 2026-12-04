'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Bars } from '@/components/bars';
import { PageHead } from '@/components/ui';
import { money } from '@/lib/logic';
import { planning } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

const COVER_DAYS = 7; // order enough for a week after the delivery arrives
const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function StockMind() {
  const { t, language } = useLanguage();
  const { products, batches, stockOf, purchaseDrafts, savePurchase, removePurchase, notify } = useDemo();
  const [pid, setPid] = useState(planning[0].productId);
  const drafted = new Set(purchaseDrafts.map(row => row.productId));

  const plan = (productId: string) => {
    const pl = planning.find(p => p.productId === productId)!;
    const horizon = pl.leadTimeDays + COVER_DAYS;
    const demand = pl.forecast.slice(0, horizon).reduce((a, b) => a + b, 0);
    const stock = stockOf(productId);
    return { pl, horizon, demand, stock, order: Math.max(0, demand + pl.safetyStock - stock) };
  };
  const cur = plan(pid);
  const p = products.find(x => x.id === pid)!;
  const cost = batches.find(b => b.productId === pid)?.costPrice ?? 0;
  // Forecast starts Sunday 6 Dec, the day after the demo day.
  const labels = cur.pl.forecast.map((_, i) => dayLabels[i % 7]);

  return (
    <>
      <PageHead title={t("StockMind")} sub={t("Two weeks of expected demand per product, and how much to order so you neither run out nor overbuy.")}>
      </PageHead>

      <div className="tabs mb-8" role="group" aria-label={t("Product")}>
        {planning.map(pl => {
          const x = products.find(y => y.id === pl.productId)!;
          return <button key={pl.productId} type="button" className="chip" aria-pressed={pid === pl.productId} onClick={() => setPid(pl.productId)}>{t(x.name)}</button>;
        })}
      </div>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="panel" aria-labelledby="fc-title">
          <h2 id="fc-title" className="section-title">{t(p.name)}: expected daily sales, 6 to 19 Dec</h2>
          <p className="muted mb-4 text-sm">{language === 'bn' ? `হালকা সবুজ অংশে সরবরাহের সময় দেখানো হয়েছে (${cur.pl.leadTimeDays} দিন)। শুক্রবার চাহিদা বেশি।` : `The pale green band is the ${cur.pl.leadTimeDays}-day supplier lead time. Friday peaks are the weekend.`}</p>
          <Bars values={cur.pl.forecast} labels={labels} highlight={cur.pl.forecast.map((_, i) => i).filter(i => i % 7 === 5)} shade={[0, cur.pl.leadTimeDays]} summary={`Forecast for ${p.name}`} />
        </section>

        <section className="card grid content-start gap-4 p-6" aria-labelledby="order-title">
          <h2 id="order-title" className="section-title">{t("Suggested order")}</h2>
          <p className="big-figure big-figure--sm">{cur.order}</p>
          <p className="-mt-2 font-semibold">{language === 'bn' ? `${t(p.unit)} ${t(p.name)}, আনুমানিক` : `${p.unit}s of ${p.name}, about`} {money(cur.order * cost)} {t("at cost")}</p>
          <hr className="rule" />
          <dl className="num grid grid-cols-[minmax(0,1fr)_auto] gap-y-2 text-sm">
            <dt>{language === 'bn' ? `সরবরাহের সময় ও বাড়তি ${COVER_DAYS} দিন মিলিয়ে চাহিদা (মোট ${cur.horizon} দিন)` : `Demand over lead time + ${COVER_DAYS} days (${cur.horizon} days)`}</dt><dd className="m-0 text-right font-semibold">{cur.demand}</dd>
            <dt>{t("Safety stock")}</dt><dd className="m-0 text-right font-semibold">+ {cur.pl.safetyStock}</dd>
            <dt>{t("Already in stock")}</dt><dd className="m-0 text-right font-semibold">− {cur.stock}</dd>
            <dt className="font-semibold">{t("Order")}</dt><dd className="m-0 text-right font-semibold">= {cur.order}</dd>
          </dl>
          {drafted.has(pid)
            ? <a href="#purchase-draft" className="btn justify-self-start"><Check size={14} aria-hidden="true" /> {t("View purchase draft")}</a>
            : <button type="button" className="btn btn--primary justify-self-start" disabled={cur.order === 0} onClick={() => {
              notify(savePurchase({ productId: pid, quantity: cur.order, unitCost: cost }) ? `${p.name} added to your purchase draft.` : 'Could not save the draft in this browser.');
            }}>{t("Add to purchase draft")}</button>}
        </section>
      </div>

      <section id="purchase-draft" className="mt-12" aria-labelledby="purchase-title">
        <h2 id="purchase-title" className="section-title mb-3">{t("Purchase Draft")}</h2>
        <p className="muted mb-4">{t("Your saved shopping list. Update the remaining quantity after a partial purchase. Record received stock separately in")} <Link href="/retailer/inventory" className="underline">{t("Inventory")}</Link>.</p>
        {purchaseDrafts.length === 0 ? <p className="panel">{t("Add a suggested order to start your list.")}</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>{t("Product")}</th><th>{t("Quantity left to buy")}</th><th>{t("Estimated cost")}</th><th>{t("Actions")}</th></tr></thead>
              <tbody>{purchaseDrafts.map(row => {
                const product = products.find(item => item.id === row.productId);
                const name = product?.name ?? row.productId;
                return <tr key={row.productId}>
                  <td className="font-semibold">{name}{product && <small className="muted block">{language === 'bn' ? 'একক' : 'Unit'}: {t(product.unit)}</small>}</td>
                  <td>
                    <form key={row.quantity} className="flex items-center gap-2" onSubmit={event => {
                      event.preventDefault();
                      const quantity = Number(new FormData(event.currentTarget).get('quantity'));
                      notify(savePurchase({ ...row, quantity }) ? 'Remaining quantity saved.' : 'Could not save that quantity.');
                    }}>
                      <input className="input w-24" aria-label={`Quantity left for ${name}`} name="quantity" type="number" min={1} step={1} required defaultValue={row.quantity} />
                      <button type="submit" className="btn">{t("Save")}</button>
                    </form>
                  </td>
                  <td className="num">{money(row.quantity * row.unitCost)}</td>
                  <td><div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn--primary" onClick={() => notify(removePurchase(row.productId) ? `${name} marked as bought.` : 'Could not update the draft.')}>{t("Mark as bought")}</button>
                    <button type="button" className="btn" onClick={() => notify(removePurchase(row.productId) ? `${name} removed from the draft.` : 'Could not update the draft.')}>{t("Remove")}</button>
                  </div></td>
                </tr>;
              })}</tbody>
            </table>
            <p className="p-3 text-right font-semibold">{language === 'bn' ? 'আনুমানিক মোট' : 'Estimated total'}: {money(purchaseDrafts.reduce((total, row) => total + row.quantity * row.unitCost, 0))}</p>
          </div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="all-title">
        <h2 id="all-title" className="section-title mb-3">{t("All tracked products")}</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{t("Product")}</th><th className="r">{t("In stock")}</th><th className="r">{t("Next 7 days")}</th><th className="r">{t("Lead time")}</th><th className="r">{t("Order")}</th><th>{t("Draft")}</th></tr></thead>
            <tbody>{planning.map(pl => {
              const r = plan(pl.productId);
              const x = products.find(y => y.id === pl.productId)!;
              return <tr key={pl.productId}><td className="font-semibold">{t(x.name)}</td><td className="r">{r.stock}</td><td className="r">{pl.forecast.slice(0, 7).reduce((a, b) => a + b, 0)}</td><td className="r">{pl.leadTimeDays} {pl.leadTimeDays === 1 ? t('day') : t('days')}</td><td className="r font-semibold">{r.order}</td><td>{drafted.has(pl.productId) ? <span className="tag tone-leaf">{t("Drafted")}</span> : '-'}</td></tr>;
            })}</tbody>
          </table>
        </div>
        <p className="note mt-3">{t("Forecasts use sample data. Suggested orders update when stock changes.")}</p>
      </section>
    </>
  );
}
