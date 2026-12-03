'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { Dialog, Empty, PageHead, Tile } from '@/components/ui';
import { atRisk, money, transferPrice } from '@/lib/logic';
import { nearbyRequests, shops } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

export default function StockBridge() {
  const { products, batches, stockOf, requests, addRequest, cancelRequest, drafts, draft, notify } = useDemo();
  const [open, setOpen] = useState(false);
  const [pid, setPid] = useState('');
  const [qty, setQty] = useState('');
  const chosen = products.find(p => p.id === pid);
  const amount = Number(qty);
  const valid = !!chosen && Number.isInteger(amount) && amount >= 1 && amount <= 10000;

  return (
    <>
      <PageHead title="StockBridge" sub="Move surplus to nearby shops that are short, and ask them for what you need. Transfers are drafts until both shops approve.">
        <button type="button" className="btn btn--primary" onClick={() => setOpen(true)}>Request stock</button>
      </PageHead>

      <section aria-labelledby="incoming-title" className="mb-12">
        <h2 id="incoming-title" className="section-title mb-3">Nearby shops are asking for</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Shop</th><th>Needs</th><th className="r">You have spare</th><th className="r">Transfer price</th><th>Action</th></tr></thead>
            <tbody>
              {nearbyRequests.map(r => {
                const shop = shops.find(s => s.id === r.shopId)!;
                const p = products.find(x => x.id === r.productId)!;
                const spare = batches.filter(b => b.productId === r.productId).reduce((t, b) => t + atRisk(b), 0);
                const b = batches.find(x => x.productId === r.productId && atRisk(x) > 0);
                const key = `transfer:${b?.id}`;
                return (
                  <tr key={r.id}>
                    <td><p className="font-bold">{shop.name}</p><p className="muted text-xs">{shop.area}, {shop.distanceKm} km</p></td>
                    <td><div className="flex items-center gap-3"><Tile product={p} small /><span>{r.quantity} × {p.name}</span></div></td>
                    <td className="r font-bold">{spare}</td>
                    <td className="r">{b ? `${money(transferPrice(b))} each` : '—'}</td>
                    <td>
                      {drafts[key]
                        ? <span className="tag fill-lime"><Check size={14} aria-hidden="true" />Drafted</span>
                        : <button type="button" className="btn btn--ink" disabled={!b} onClick={() => { draft(key); notify(`Transfer of ${Math.min(r.quantity, spare)} drafted for ${shop.name}. Nothing was sent.`); }}>Offer {Math.min(r.quantity, spare)}</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="demo-note mt-3">Sample requests from fictional shops. Spare = units at risk of expiring unsold. Priced at cost plus 12.5%.</p>
      </section>

      <section aria-labelledby="mine-title">
        <h2 id="mine-title" className="section-title mb-3">My requests</h2>
        {requests.length === 0 ? (
          <Empty title="You have not asked nearby shops for anything yet.">
            <button type="button" className="btn" onClick={() => setOpen(true)}>Request stock</button>
          </Empty>
        ) : (
          <ul className="m-0 grid list-none gap-0 p-0">
            {requests.map(r => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-rule py-3">
                <span><strong>{r.quantity} × {r.productName}</strong> <span className="muted text-sm">({r.unit})</span></span>
                <span className="flex items-center gap-2">
                  <span className={`tag ${r.status === 'open' ? 'fill-lime' : ''}`}>{r.status === 'open' ? 'Open' : 'Cancelled'}</span>
                  {r.status === 'open' && <button type="button" className="btn" onClick={() => cancelRequest(r.id)}>Cancel</button>}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="demo-note mt-3">Your requests stay in this browser for this demo account.</p>
      </section>

      <Dialog open={open} onClose={() => setOpen(false)} title="Request stock">
        <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          if (!valid) return;
          addRequest(chosen!.name, chosen!.unit, amount);
          setOpen(false); setPid(''); setQty('');
          notify('Request added to My requests. Nearby shops would see it once the backend is live.');
        }}>
          <label className="field">Product
            <select className="input" required value={pid} onChange={e => setPid(e.target.value)}>
              <option value="">Choose a product</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}, {p.pack} ({stockOf(p.id)} in stock)</option>)}
            </select>
          </label>
          <label className="field">Quantity{chosen ? ` in ${chosen.unit}s` : ''}
            <input className="input" type="number" inputMode="numeric" min={1} max={10000} step={1} required value={qty} onChange={e => setQty(e.target.value)} placeholder="12" />
            <small>{qty && !valid ? 'A whole number from 1 to 10,000.' : ''}</small>
          </label>
          <button type="submit" className="btn btn--primary justify-self-start" disabled={!valid}>Add request</button>
        </form>
      </Dialog>
    </>
  );
}
