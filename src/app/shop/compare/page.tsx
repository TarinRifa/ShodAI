'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Empty, PageHead } from '@/components/ui';
import { compareBasket, money } from '@/lib/logic';
import { shopPrices, shops } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

const sample: Record<string, number> = { rice: 1, dal: 2, oil: 1, eggs: 1, onion: 2 };
const shopName = (id: string) => shops.find(s => s.id === id)!.name;

export default function Compare() {
  const { products, cart, setQty } = useDemo();
  const [budget, setBudget] = useState('');
  const items = products.filter(p => cart[p.id]);
  const { quotes, split, splitTotal, stops } = compareBasket(cart, shopPrices, shops.map(s => s.id));
  const full = quotes.filter(q => q.missing.length === 0).sort((a, b) => a.total - b.total);
  const best = full[0];
  const cap = Number(budget);
  const hasBudget = budget !== '' && Number.isFinite(cap) && cap > 0;
  const cheapest = Math.min(splitTotal, best?.total ?? Infinity);

  if (items.length === 0) {
    return (
      <>
        <PageHead title="Compare a basket" sub="See what the same groceries cost at each nearby shop, and whether splitting the trip saves enough to bother." />
        <Empty title="Your basket is empty.">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn--primary" onClick={() => Object.entries(sample).forEach(([id, q]) => setQty(id, q))}>Try a sample weekly basket</button>
          </div>
        </Empty>
      </>
    );
  }

  return (
    <>
      <PageHead title="Compare a basket" sub="Same groceries, four shops. Prices are sample shelf prices for the demo.">
        <label className="field w-44">Budget (৳), optional
          <input className="input" type="number" inputMode="numeric" min={1} step={1} placeholder="1500" value={budget} onChange={e => setBudget(e.target.value)} />
        </label>
      </PageHead>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section aria-labelledby="list-title">
          <h2 id="list-title" className="section-title mb-3">Your list</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            {items.map(p => (
              <li key={p.id} className="flex items-center justify-between gap-3 border-b-2 border-dashed border-rule py-2">
                <div><p className="font-bold">{p.name}</p><p className="muted text-xs">{p.pack}</p></div>
                <div className="flex items-center gap-1">
                  <button type="button" className="icon-btn" aria-label={`One less ${p.name}`} onClick={() => setQty(p.id, cart[p.id] - 1)}><Minus size={16} /></button>
                  <span className="num w-8 text-center font-extrabold" aria-live="polite">{cart[p.id]}</span>
                  <button type="button" className="icon-btn" aria-label={`One more ${p.name}`} onClick={() => setQty(p.id, cart[p.id] + 1)}><Plus size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="quote-title">
          <h2 id="quote-title" className="section-title mb-3">What it costs</h2>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Shop</th><th>Distance</th><th className="r">Basket total</th><th>Notes</th></tr></thead>
            <tbody>{quotes.map(q => (
              <tr key={q.shopId}>
                <td className="font-bold">{shopName(q.shopId)}</td>
                <td>{shops.find(s => s.id === q.shopId)!.distanceKm} km</td>
                <td className="r text-base font-extrabold">{q.missing.length ? '—' : money(q.total)}</td>
                <td><div className="flex flex-wrap gap-1">
                  {q === best && <span className="tag fill-lime">Cheapest one-stop</span>}
                  {q.missing.length > 0 && <span className="tag">Missing {q.missing.map(id => products.find(p => p.id === id)!.name).join(', ')}</span>}
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>

          <div className="diecut mt-8 grid gap-3 p-6">
            <h3 className="section-title">{stops > 1 ? `Split across ${stops} shops: ${money(splitTotal)}` : `Everything at ${shopName(split[0].shopId)}: ${money(splitTotal)}`}</h3>
            {best && stops > 1 && <p>{best.total - splitTotal > 0 ? `${money(best.total - splitTotal)} less than one stop at ${shopName(best.shopId)}, for ${stops - 1} extra stop${stops > 2 ? 's' : ''}.` : 'No cheaper than one stop.'}</p>}
            <ul className="m-0 grid list-none gap-1 p-0 text-sm">
              {split.map(l => <li key={l.productId} className="flex justify-between gap-3"><span>{l.qty} × {products.find(p => p.id === l.productId)!.name} at {shopName(l.shopId)}</span><span className="num font-bold">{money(l.lineTotal)}</span></li>)}
            </ul>
            {hasBudget && <p className={`tag justify-self-start ${cheapest <= cap ? 'fill-lime' : 'fill-pink'}`}>{cheapest <= cap ? `Fits your ${money(cap)} budget with ${money(cap - cheapest)} to spare` : `${money(cheapest - cap)} over your ${money(cap)} budget`}</p>}
          </div>
          <p className="demo-note mt-3">After 11 Dec the optimiser also weighs distance and live FreshDeal prices.</p>
        </section>
      </div>
    </>
  );
}
