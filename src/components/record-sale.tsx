'use client';

import { useState } from 'react';
import { Dialog } from './ui';
import { money } from '@/lib/logic';
import { useDemo } from '@/lib/store';

/** Records a sample sale. Stock leaves the earliest-expiring batch first and can never go below zero. */
export function RecordSale({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products, batches, stockOf, recordSale, notify } = useDemo();
  const [pid, setPid] = useState('');
  const [qty, setQty] = useState('1');
  const [error, setError] = useState('');
  const p = products.find(x => x.id === pid);
  const price = batches.find(b => b.productId === pid)?.price;

  return (
    <Dialog open={open} onClose={onClose} title="Record a sale">
      <form className="grid gap-4" onSubmit={e => {
        e.preventDefault();
        const err = recordSale(pid, Number(qty));
        if (err) { setError(err); return; }
        notify(`Sold ${qty} × ${p?.name}. Stock taken from the earliest-expiring batch.`);
        setPid(''); setQty('1'); setError(''); onClose();
      }}>
        <label className="field">Product
          <select className="input" required value={pid} onChange={e => { setPid(e.target.value); setError(''); }}>
            <option value="">Choose a product</option>
            {products.map(x => <option key={x.id} value={x.id} disabled={stockOf(x.id) === 0}>{x.name}, {x.pack} ({stockOf(x.id)} left)</option>)}
          </select>
        </label>
        <label className="field">Quantity
          <input className="input" type="number" inputMode="numeric" min={1} max={p ? stockOf(p.id) : undefined} step={1} required value={qty} onChange={e => { setQty(e.target.value); setError(''); }} />
          <small>{p && price ? `${money(price)} each` : ''}</small>
        </label>
        <p className="min-h-[1lh]" role="alert">{error && <span className="error-text">{error}</span>}</p>
        <button type="submit" className="btn btn--primary justify-self-start" disabled={!pid}>Record sale</button>
        <p className="demo-note">Updates this browser’s sample inventory only. Resets on refresh.</p>
      </form>
    </Dialog>
  );
}
