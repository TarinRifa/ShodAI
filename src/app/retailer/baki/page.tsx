'use client';

import { useState } from 'react';
import { Dialog, PageHead } from '@/components/ui';
import { daysBetween, formatDate, money } from '@/lib/logic';
import { DEMO_TODAY } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { LedgerAccount } from '@/lib/types';

const bnDigits = (s: string) => s.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[Number(d)]);

export default function Baki() {
  const { ledger, recordPayment, notify } = useDemo();
  const [remind, setRemind] = useState<LedgerAccount | null>(null);
  const [paying, setPaying] = useState<LedgerAccount | null>(null);
  const [amount, setAmount] = useState('');
  const owed = ledger.reduce((t, a) => t + a.balance, 0);
  const overdue = ledger.filter(a => a.balance > 0 && daysBetween(DEMO_TODAY, a.due) < 0);
  const amt = Number(amount);
  const validAmt = !!paying && Number.isInteger(amt) && amt >= 1 && amt <= paying.balance;

  return (
    <>
      <PageHead title="Smart Baki" sub="The shop’s credit khata, kept digitally. Reminders go out in Bangla only when you send them; nothing here scores or refuses a customer." />
      <dl className="mb-10 grid grid-cols-2 gap-6 lg:grid-cols-3">
        <div className="stat"><dt>Customers owe</dt><dd>{money(owed)}</dd></div>
        <div className="stat"><dt>Past due</dt><dd>{money(overdue.reduce((t, a) => t + a.balance, 0))} <small>{overdue.length} account{overdue.length === 1 ? '' : 's'}</small></dd></div>
        <div className="stat"><dt>Open accounts</dt><dd>{ledger.filter(a => a.balance > 0).length}</dd></div>
      </dl>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Customer</th><th>Phone</th><th className="r">Owes</th><th>Due</th><th>Last paid</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            {ledger.map(a => {
              const late = a.balance > 0 && daysBetween(DEMO_TODAY, a.due) < 0;
              return (
                <tr key={a.id}>
                  <td className="font-bold">{a.name}</td>
                  <td className="muted">{a.phone}</td>
                  <td className="r text-base font-extrabold">{money(a.balance)}</td>
                  <td>{a.balance === 0 ? <span className="tag fill-lime">Paid up</span> : late ? <span className="tag fill-pink">{formatDate(a.due)}, {-daysBetween(DEMO_TODAY, a.due)} days late</span> : formatDate(a.due)}</td>
                  <td>{formatDate(a.lastPayment)}</td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn btn--quiet" disabled={!a.balance} onClick={() => setRemind(a)}>Reminder</button>
                      <button type="button" className="btn" disabled={!a.balance} onClick={() => { setPaying(a); setAmount(String(a.balance)); }}>Record payment</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="demo-note mt-3">Fictional customers. Phone numbers are masked placeholders.</p>

      <Dialog open={!!remind} onClose={() => setRemind(null)} title="Reminder preview">
        {remind && <>
          <blockquote lang="bn" className="m-0 rounded-2xl fill-lime p-4 text-lg leading-relaxed">
            আসসালামু আলাইকুম {remind.name.split(' ')[0]} ভাই/আপা, নাবিল স্টোরে আপনার বাকি ৳{bnDigits(remind.balance.toLocaleString('en-IN'))}। সুবিধামতো সময়ে পরিশোধ করবেন। ধন্যবাদ।
          </blockquote>
          <p className="text-sm">In English: “{remind.name.split(' ')[0]}, your balance at Nabil Store is {money(remind.balance)}. Please pay when convenient. Thank you.”</p>
          <p className="demo-note">After the build window this goes by SMS with an optional bKash or Nagad link, sent only when you press send.</p>
          <button type="button" className="btn btn--primary justify-self-start" onClick={() => { notify(`Reminder to ${remind.name} previewed. No SMS was sent.`); setRemind(null); }}>Send (simulated)</button>
        </>}
      </Dialog>

      <Dialog open={!!paying} onClose={() => setPaying(null)} title="Record a payment">
        {paying && <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          if (!validAmt) return;
          recordPayment(paying.id, amt);
          notify(`${money(amt)} recorded from ${paying.name}.`);
          setPaying(null);
        }}>
          <p>{paying.name} owes <strong>{money(paying.balance)}</strong>.</p>
          <label className="field">Amount received (৳)
            <input className="input" type="number" inputMode="numeric" min={1} max={paying.balance} step={1} value={amount} onChange={e => setAmount(e.target.value)} />
            <small>{amount && !validAmt ? `A whole amount from 1 to ${paying.balance}.` : ''}</small>
          </label>
          <button type="submit" className="btn btn--primary justify-self-start" disabled={!validAmt}>Record payment</button>
        </form>}
      </Dialog>
    </>
  );
}
