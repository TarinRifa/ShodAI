'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { Dialog } from './ui';
import { formatDate, money } from '@/lib/logic';
import { BAKI_DUE, useDemo } from '@/lib/store';
import { paymentMethods, type PaymentMethod } from '@/lib/types';

/** Records a sample sale. Stock leaves the earliest-expiring batch first and can never go below zero. */
export function RecordSale({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, language } = useLanguage();
  const { products, batches, stockOf, recordSale, ledger, notify } = useDemo();
  const [pid, setPid] = useState('');
  const [qty, setQty] = useState('1');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [who, setWho] = useState(''); // a khata id, or 'new'
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [error, setError] = useState('');
  const p = products.find(x => x.id === pid);
  const price = batches.find(b => b.productId === pid)?.price;

  const errStock = /^Only (\d+) in stock\.$/.exec(error);
  return (
    <Dialog open={open} onClose={onClose} title={t("Record a sale")}>
      <form className="grid gap-4" onSubmit={e => {
        e.preventDefault();
        const customer = method !== 'Baki' ? undefined : who === 'new' ? { name: newName, phone: newPhone } : who ? { id: who } : undefined;
        const err = recordSale(pid, Number(qty), method, customer);
        if (err) { setError(err); return; }
        const taker = who === 'new' ? newName.trim() : ledger.find(a => a.id === who)?.name;
        const onBaki = method !== 'Baki' ? '' : language === 'bn' ? ` ${taker}-এর বাকির খাতায় যোগ হয়েছে।` : ` Added to ${taker}’s baki.`;
        notify((language === 'bn' ? `${t(p?.name ?? "")} বিক্রি হয়েছে। পরিমাণ: ${qty}। মজুতের হিসাব আপডেট হয়েছে।` : `Sold ${qty} × ${p?.name}. Stock taken from the earliest-expiring batch.`) + onBaki);
        setPid(''); setQty('1'); setMethod('Cash'); setWho(''); setNewName(''); setNewPhone(''); setError(''); onClose();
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
        <label className="field">{t("Paid by")}
          <select className="input" value={method} onChange={e => { setMethod(e.target.value as PaymentMethod); setError(''); }}>
            {paymentMethods.map(m => <option key={m} value={m}>{t(m)}</option>)}
          </select>
        </label>
        {method === 'Baki' && <>
          <label className="field">{t("Customer")}
            <select className="input" required value={who} onChange={e => { setWho(e.target.value); setError(''); }}>
              <option value="">{t("Choose a customer")}</option>
              {ledger.map(a => <option key={a.id} value={a.id}>{a.name} ({language === 'bn' ? `বাকি ${money(a.balance)}` : `owes ${money(a.balance)}`})</option>)}
              <option value="new">{t("New customer")}</option>
            </select>
          </label>
          {who === 'new' && <div className="form-grid">
            <label className="field">{t("Customer name")}<input className="input" required maxLength={60} value={newName} onChange={e => { setNewName(e.target.value); setError(''); }} /></label>
            <label className="field">{t("Mobile number")}<input className="input" type="tel" inputMode="tel" required maxLength={16} value={newPhone} onChange={e => { setNewPhone(e.target.value); setError(''); }} placeholder="01712-345678" /></label>
          </div>}
          <p className="note">{language === 'bn' ? `পরিশোধের তারিখ ${formatDate(BAKI_DUE)}। Smart Baki থেকে বদলানো যায়।` : `Due on ${formatDate(BAKI_DUE)}. You can change it in Smart Baki.`}</p>
        </>}
        <p className="min-h-[1lh]" role="alert">{error && <span className="error-text">{language === 'bn' && errStock ? `মজুতে আছে মাত্র ${errStock[1]}টি।` : t(error)}</span>}</p>
        <button type="submit" className="btn btn--primary justify-self-start" disabled={!pid}>{t("Record sale")}</button>
        <p className="note">{t("Stock leaves the earliest-expiring batch first.")}</p>
      </form>
    </Dialog>
  );
}
