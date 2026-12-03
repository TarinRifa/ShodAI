'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { Bars } from '@/components/bars';
import { PageHead } from '@/components/ui';
import { money } from '@/lib/logic';
import { planning } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

const COVER_DAYS = 7; // order enough for a week after the delivery arrives
const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function StockMind() {
  const { products, batches, stockOf, notify } = useDemo();
  const [pid, setPid] = useState(planning[0].productId);
  const [drafted, setDrafted] = useState<Record<string, number>>({});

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
      <PageHead title="StockMind" sub="Two weeks of expected demand per product, and how much to order so you neither run out nor overbuy.">
        <span className="tag">Sample forecasts. No model runs in this demo.</span>
      </PageHead>

      <div className="tabs mb-8" role="group" aria-label="Product">
        {planning.map(pl => {
          const x = products.find(y => y.id === pl.productId)!;
          return <button key={pl.productId} type="button" className="chip" aria-pressed={pid === pl.productId} onClick={() => setPid(pl.productId)}>{x.name}</button>;
        })}
      </div>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="fc-title">
          <h2 id="fc-title" className="section-title">{p.name}: expected daily sales, 6 to 19 Dec</h2>
          <p className="muted mb-4 text-sm">The lime band is the {cur.pl.leadTimeDays}-day supplier lead time. Friday peaks are the weekend.</p>
          <Bars values={cur.pl.forecast} labels={labels} highlight={cur.pl.forecast.map((_, i) => i).filter(i => i % 7 === 5)} shade={[0, cur.pl.leadTimeDays]} summary={`Sample forecast for ${p.name}`} />
        </section>

        <section className="diecut grid content-start gap-4 p-6" aria-labelledby="order-title">
          <h2 id="order-title" className="section-title">Suggested order</h2>
          <p className="big-figure big-figure--sm">{cur.order}</p>
          <p className="-mt-2 font-bold">{p.unit}s of {p.name}, about {money(cur.order * cost)} at cost</p>
          <hr className="rule" />
          <dl className="num grid grid-cols-[minmax(0,1fr)_auto] gap-y-2 text-sm">
            <dt>Demand over lead time + {COVER_DAYS} days ({cur.horizon} days)</dt><dd className="m-0 text-right font-bold">{cur.demand}</dd>
            <dt>Safety stock</dt><dd className="m-0 text-right font-bold">+ {cur.pl.safetyStock}</dd>
            <dt>Already in stock</dt><dd className="m-0 text-right font-bold">− {cur.stock}</dd>
            <dt className="font-extrabold">Order</dt><dd className="m-0 text-right font-extrabold">= {cur.order}</dd>
          </dl>
          {drafted[pid] !== undefined
            ? <span className="tag fill-lime justify-self-start"><Check size={14} aria-hidden="true" />In purchase draft</span>
            : <button type="button" className="btn btn--primary justify-self-start" disabled={cur.order === 0} onClick={() => { setDrafted(d => ({ ...d, [pid]: cur.order })); notify(`${cur.order} ${p.unit}s of ${p.name} added to a local purchase draft. Nothing was ordered.`); }}>Add to purchase draft</button>}
        </section>
      </div>

      <section className="mt-12" aria-labelledby="all-title">
        <h2 id="all-title" className="section-title mb-3">All tracked products</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th className="r">In stock</th><th className="r">Next 7 days</th><th className="r">Lead time</th><th className="r">Order</th><th>Draft</th></tr></thead>
            <tbody>{planning.map(pl => {
              const r = plan(pl.productId);
              const x = products.find(y => y.id === pl.productId)!;
              return <tr key={pl.productId}><td className="font-bold">{x.name}</td><td className="r">{r.stock}</td><td className="r">{pl.forecast.slice(0, 7).reduce((a, b) => a + b, 0)}</td><td className="r">{pl.leadTimeDays} days</td><td className="r font-bold">{r.order}</td><td>{drafted[pl.productId] !== undefined ? <span className="tag fill-lime">Drafted</span> : '—'}</td></tr>;
            })}</tbody>
          </table>
        </div>
        <p className="demo-note mt-3">After 11 Dec the forecast comes from a moving-average baseline compared against XGBoost on the shop’s own sales history.</p>
      </section>
    </>
  );
}
