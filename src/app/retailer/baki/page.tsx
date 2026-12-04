'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { Dialog, PageHead } from '@/components/ui';
import { daysBetween, formatDate, money } from '@/lib/logic';
import { DEMO_TODAY } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { LedgerAccount } from '@/lib/types';

const bnDigits = (s: string) => s.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[Number(d)]);

export default function Baki() {
  const { t } = useLanguage();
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
      <PageHead title={t("Smart Baki")} sub={t("The shop’s credit khata, kept digitally. Reminders go out in Bangla only when you send them; nothing here scores or refuses a customer.")} />
      <dl className="mb-10 grid grid-cols-2 gap-6 lg:grid-cols-3">
        <div className="stat"><dt>{t("Customers owe")}</dt><dd>{money(owed)}</dd></div>
        <div className="stat"><dt>{t("Past due")}</dt><dd>{money(overdue.reduce((t, a) => t + a.balance, 0))} <small>{overdue.length} account{overdue.length === 1 ? '' : 's'}</small></dd></div>
        <div className="stat"><dt>{t("Open accounts")}</dt><dd>{ledger.filter(a => a.balance > 0).length}</dd></div>
      </dl>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>{t("Customer")}</th><th>{t("Phone")}</th><th className="r">{t("Owes")}</th><th>{t("Due")}</th><th>{t("Last paid")}</th><th><span className="visually-hidden">{t("Actions")}</span></th></tr></thead>
          <tbody>
            {ledger.map(a => {
              const late = a.balance > 0 && daysBetween(DEMO_TODAY, a.due) < 0;
              return (
                <tr key={a.id}>
                  <td className="font-semibold">{a.name}</td>
                  <td className="muted">{a.phone}</td>
                  <td className="r text-base font-semibold">{money(a.balance)}</td>
                  <td>{a.balance === 0 ? <span className="tag tone-leaf">{t("Paid up")}</span> : late ? <span className="tag tone-accent">{formatDate(a.due)}, {-daysBetween(DEMO_TODAY, a.due)} days late</span> : formatDate(a.due)}</td>
                  <td>{formatDate(a.lastPayment)}</td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn btn--quiet" disabled={!a.balance} onClick={() => setRemind(a)}>{t("Reminder")}</button>
                      <button type="button" className="btn" disabled={!a.balance} onClick={() => { setPaying(a); setAmount(String(a.balance)); }}>{t("Record payment")}</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note mt-3">{t("Phone numbers are partly hidden for privacy.")}</p>

      <Dialog open={!!remind} onClose={() => setRemind(null)} title={t("Reminder preview")}>
        {remind && <>
          <blockquote lang="bn" className="m-0 rounded-lg tone-leaf p-4 text-lg leading-relaxed">
            আসসালামু আলাইকুম {remind.name.split(' ')[0]} ভাই/আপা, নাবিল স্টোরে আপনার বাকি ৳{bnDigits(remind.balance.toLocaleString('en-IN'))}। সুবিধামতো সময়ে পরিশোধ করবেন। ধন্যবাদ।
          </blockquote>
          <p className="text-sm">In English: “{remind.name.split(' ')[0]}, your balance at Nabil Store is {money(remind.balance)}. Please pay when convenient. Thank you.”</p>
          <p className="note">{t("Goes by SMS, with an optional bKash or Nagad payment link.")}</p>
          <button type="button" className="btn btn--primary justify-self-start" onClick={() => { notify(`Reminder sent to ${remind.name}.`); setRemind(null); }}>{t("Send SMS")}</button>
        </>}
      </Dialog>

      <Dialog open={!!paying} onClose={() => setPaying(null)} title={t("Record a payment")}>
        {paying && <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          if (!validAmt) return;
          recordPayment(paying.id, amt);
          notify(`${money(amt)} recorded from ${paying.name}.`);
          setPaying(null);
        }}>
          <p>{paying.name} owes <strong>{money(paying.balance)}</strong>.</p>
          <label className="field">{t("Amount received (৳)")}
            <input className="input" type="number" inputMode="numeric" min={1} max={paying.balance} step={1} value={amount} onChange={e => setAmount(e.target.value)} />
            <small>{amount && !validAmt ? `A whole amount from 1 to ${paying.balance}.` : ''}</small>
          </label>
          <button type="submit" className="btn btn--primary justify-self-start" disabled={!validAmt}>{t("Record payment")}</button>
        </form>}
      </Dialog>
    </>
  );
}
