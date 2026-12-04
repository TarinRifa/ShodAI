'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Bars } from '@/components/bars';
import { NeighbourhoodMap } from '@/components/neighbourhood-map';
import { CountUp, Tile } from '@/components/ui';
import { atRisk, daysBetween, money, rescuePlan } from '@/lib/logic';
import { DEMO_TODAY, nearbyRequests, planning, salesByDay, shops, suppliers } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

const route = { transfer: 'Transfer', return: 'Supplier return', freshdeal: 'FreshDeal' } as const;

export default function Today() {
  const { account, batches, products, stockOf, ledger, salesToday, askCopilot } = useDemo();
  const risky = batches.filter(b => atRisk(b) > 0).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  const riskUnits = risky.reduce((t, b) => t + atRisk(b), 0);
  const riskValue = risky.reduce((t, b) => t + atRisk(b) * b.costPrice, 0);
  const low = planning.filter(p => stockOf(p.productId) < p.safetyStock + p.forecast.slice(0, p.leadTimeDays).reduce((a, b) => a + b, 0));
  const owed = ledger.reduce((t, a) => t + a.balance, 0);
  const product = (id: string) => products.find(p => p.id === id)!;

  return (
    <>
      <section className="day-hero" aria-labelledby="day-title">
        <div>
          <h1 id="day-title"><CountUp value={riskUnits} /> units could expire unsold.</h1>
          <p>Here is what to rescue, restock and collect today at {account?.shop?.name ?? 'your shop'}.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link className="btn btn--primary btn--lg" href="/retailer/rescue">Plan rescues</Link>
            <button type="button" className="btn btn--night btn--lg" onClick={() => askCopilot('What is about to expire?')}>Ask the copilot</button>
          </div>
        </div>
        <NeighbourhoodMap />
      </section>

      <dl className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="stat"><dt>Sales today so far</dt><dd>{money(9650 + salesToday)}</dd></div>
        <div className="stat"><dt>Stock value at risk</dt><dd>{money(riskValue)} <small>at cost</small></dd></div>
        <div className="stat"><dt>Below reorder level</dt><dd>{low.length} <small>products</small></dd></div>
        <div className="stat"><dt>Customers owe</dt><dd>{money(owed)}</dd></div>
      </dl>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section aria-labelledby="queue-title">
          <div className="mb-3 flex items-end justify-between gap-4">
            <h2 id="queue-title" className="section-title">Rescue queue</h2>
            <Link className="btn btn--quiet" href="/retailer/rescue">Open Retail Rescue <ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Batch</th><th>Expires</th><th className="r">At risk</th><th className="r">Value</th><th>Best first move</th></tr></thead>
              <tbody>
                {risky.map(b => {
                  const p = product(b.productId);
                  const req = nearbyRequests.find(r => r.productId === b.productId);
                  const plan = rescuePlan(b, suppliers.find(s => s.id === p.supplierId), req && { quantity: req.quantity, shopName: shops.find(s => s.id === req.shopId)!.name });
                  const days = daysBetween(DEMO_TODAY, b.expiresOn);
                  return (
                    <tr key={b.id}>
                      <td><div className="flex items-center gap-3"><Tile product={p} small /><div><p className="font-semibold">{p.name}</p><p className="muted text-xs">{p.pack}, {b.qty} in batch</p></div></div></td>
                      <td>{days <= 2 ? <span className="tag tone-accent">{days === 1 ? 'Tomorrow' : `${days} days`}</span> : <span className="tag">{days} days</span>}</td>
                      <td className="r font-semibold">{atRisk(b)}</td>
                      <td className="r">{money(atRisk(b) * b.costPrice)}</td>
                      <td><Link className="btn btn--quiet" href={`/retailer/rescue#${b.id}`}>{plan[0] ? route[plan[0].kind] : 'Review'}</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="note mt-3">At risk = units in the batch minus expected sales before its expiry date. Value at cost price.</p>
        </section>

        <div className="grid content-start gap-8">
          <section aria-labelledby="low-title">
            <h2 id="low-title" className="section-title mb-3">Running low</h2>
            <ul className="m-0 grid list-none gap-0 p-0">
              {low.map(pl => {
                const p = product(pl.productId);
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 border-b border-rule py-3">
                    <span><strong>{p.name}</strong> <span className="muted text-sm">{stockOf(p.id)} {p.unit}s left</span></span>
                    <Link className="btn btn--quiet" href="/retailer/stockmind">Reorder <ArrowRight size={14} aria-hidden="true" /></Link>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="panel" aria-labelledby="week-title">
            <h2 id="week-title" className="section-title mb-3">This week’s sales</h2>
            <Bars values={salesByDay.map((d, i) => d.amount + (i === 6 ? salesToday : 0))} labels={salesByDay.map(d => d.day)} highlight={[5]} format={money} summary="Daily sales, Sunday 29 Nov to Saturday 5 Dec" />
            <p className="note mt-2">Friday is the busiest day. Today is still in progress.</p>
          </section>
        </div>
      </div>
    </>
  );
}
