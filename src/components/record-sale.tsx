'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { Dialog } from './ui';
import { money } from '@/lib/logic';
import { useDemo } from '@/lib/store';

/** Records a sample sale. Stock leaves the earliest-expiring batch first and can never go below zero. */
export function RecordSale({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, language } = useLanguage();
  const { products, batches, stockOf, recordSale, notify } = useDemo();
  const [pid, setPid] = useState('');
  const [qty, setQty] = useState('1');
  const [error, setError] = useState('');
  const p = products.find(x => x.id === pid);
  const price = batches.find(b => b.productId === pid)?.price;

  const errStock = /^Only (\d+) in stock\.$/.exec(error);
  return (
    <Dialog open={open} onClose={onClose} title={t("Record a sale")}>
      <form className="grid gap-4" onSubmit={e => {
        e.preventDefault();
        const err = recordSale(pid, Number(qty));
        if (err) { setError(err); return; }
        notify(language === 'bn' ? `${t(p?.name ?? "")} বিক্রি হয়েছে। পরিমাণ: ${qty}। মজুতের হিসাব আপডেট হয়েছে।` : `Sold ${qty} × ${p?.name}. Stock taken from the earliest-expiring batch.`);
        setPid(''); setQty('1'); setError(''); onClose();
      }}>
        <label className="field">{t("Product")}
          <select className="input" required value={pid} onChange={e => { setPid(e.target.value); setError(''); }}>
            <option value="">{t("Choose a product")}</option>
            {products.map(x => <option key={x.id} value={x.id} disabled={stockOf(x.id) === 0}>{t(x.name)}, {x.pack} ({language === 'bn' ? `মজুত: ${stockOf(x.id)}` : `${stockOf(x.id)} left`})</option>)}
          </select>
        </label>
        <label className="field">{t("Quantity")}
          <input className="input" type="number" inputMode="numeric" min={1} max={p ? stockOf(p.id) : undefined} step={1} required value={qty} onChange={e => { setQty(e.target.value); setError(''); }} />
          <small>{p && price ? (language === 'bn' ? `প্রতি ইউনিট ${money(price)}` : `${money(price)} each`) : ''}</small>
        </label>
        <p className="min-h-[1lh]" role="alert">{error && <span className="error-text">{language === 'bn' && errStock ? `মজুতে আছে মাত্র ${errStock[1]}টি।` : t(error)}</span>}</p>
        <button type="submit" className="btn btn--primary justify-self-start" disabled={!pid}>{t("Record sale")}</button>
        <p className="note">{t("Stock leaves the earliest-expiring batch first.")}</p>
      </form>
    </Dialog>
  );
}
