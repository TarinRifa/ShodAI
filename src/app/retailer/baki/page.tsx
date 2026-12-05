'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Dialog, PageHead } from '@/components/ui';
import { daysBetween, formatDate, money } from '@/lib/logic';
import { DEMO_TODAY } from '@/lib/mock-data';
import { BAKI_DUE, useDemo } from '@/lib/store';
import type { LedgerAccount } from '@/lib/types';
import type { BakiCustomer } from '@/lib/store';

const bnDigits = (s: string) => s.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[Number(d)]);
/** Shows the first three and last three digits only; example numbers are stored already hidden. */
const hidePhone = (p: string) => { const d = p.replace(/\D/g, '').slice(-11); return p.includes('•') || d.length < 6 ? p : `${d.slice(0, 3)}•• ••• ${d.slice(-3)}`; };
const day = (iso: string) => iso === '—' ? '—' : formatDate(iso);

export default function Baki() {
  const { t } = useLanguage();
  const { ledger, recordPayment, addBaki, notify, account } = useDemo();
  const shopName = account?.shop?.name ?? 'our shop';
  const [remind, setRemind] = useState<LedgerAccount | null>(null);
  const [adding, setAdding] = useState<LedgerAccount | 'new' | null>(null);
  const [history, setHistory] = useState<LedgerAccount | null>(null);
  const [paying, setPaying] = useState<LedgerAccount | null>(null);
  const [amount, setAmount] = useState('');
  const owed = ledger.reduce((t, a) => t + a.balance, 0);
  const overdue = ledger.filter(a => a.balance > 0 && daysBetween(DEMO_TODAY, a.due) < 0);
  const amt = Number(amount);
  const validAmt = !!paying && Number.isInteger(amt) && amt >= 1 && amt <= paying.balance;

  return (
    <>
      <PageHead title={t("Smart Baki")} sub={t("The shop’s credit khata, kept digitally. Reminders go out in Bangla only when you send them; nothing here scores or refuses a customer.")}>
        <button type="button" className="btn btn--primary" onClick={() => setAdding('new')}><Plus size={16} aria-hidden="true" />{t("Add customer")}</button>
      </PageHead>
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
                  <td><button type="button" className="cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 text-left font-semibold text-inherit underline decoration-[var(--color-rule-strong)] underline-offset-4 hover:decoration-current" onClick={() => setHistory(a)}>{a.name}</button></td>
                  <td className="muted whitespace-nowrap">{hidePhone(a.phone)}</td>
                  <td className="r text-base font-semibold">{money(a.balance)}</td>
                  <td>{a.balance === 0 ? <span className="tag tone-leaf">{t("Paid up")}</span> : late ? <span className="tag tone-accent">{formatDate(a.due)}, {-daysBetween(DEMO_TODAY, a.due)} days late</span> : formatDate(a.due)}</td>
                  <td>{day(a.lastPayment)}</td>
                  <td>
                    <div className="flex justify-end">
                      <button type="button" className="btn btn--quiet" onClick={() => setAdding(a)}>{t("Add baki")}</button>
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
      <p className="note mt-3">{t("Phone numbers are partly hidden for privacy.")} {t("Select a name to see that customer’s khata.")}</p>

      <Dialog open={!!adding} onClose={() => setAdding(null)} title={adding === 'new' ? t("Add customer") : t("Add baki")}>
        {adding && <BakiForm key={adding === 'new' ? 'new' : adding.id} account={adding === 'new' ? null : adding} onSave={(customer, amount, note, due) => {
          const problem = addBaki(customer, amount, note, due);
          if (!problem) { notify(adding === 'new' ? `Khata opened for ${'name' in customer ? customer.name.trim() : ''} with ${money(amount)}.` : `${money(amount)} added to ${adding.name}’s baki.`); setAdding(null); }
          return problem;
        }} />}
      </Dialog>

      <Dialog open={!!history} onClose={() => setHistory(null)} title={t("Khata")}>
        {history && <>
          <p><strong>{history.name}</strong> · {hidePhone(history.phone)}</p>
          <p>{t("Owes")} <strong className="num">{money(ledger.find(a => a.id === history.id)?.balance ?? history.balance)}</strong></p>
          <ul className="m-0 grid list-none gap-2 p-0">
            {(ledger.find(a => a.id === history.id)?.history ?? history.history).map((h, i) => (
              <li key={i} className="flex items-start justify-between gap-4 border-b border-rule py-2 text-sm">
                <span><span className="block font-semibold">{h.kind === 'baki' ? t("Took on baki") : t("Paid")}</span><span className="muted">{formatDate(h.date)}{h.note ? ` · ${h.note}` : ''}</span></span>
                <span className="num font-semibold">{h.kind === 'baki' ? '+' : '−'}{money(h.amount)}</span>
              </li>
            ))}
          </ul>
        </>}
      </Dialog>

      <Dialog open={!!remind} onClose={() => setRemind(null)} title={t("Reminder preview")}>
        {remind && <>
          <blockquote lang="bn" className="m-0 rounded-lg tone-leaf p-4 text-lg leading-relaxed">
            আসসালামু আলাইকুম {remind.name.split(' ')[0]} ভাই/আপা, {shopName}-এ আপনার বাকি ৳{bnDigits(remind.balance.toLocaleString('en-IN'))}। সুবিধামতো সময়ে পরিশোধ করবেন। ধন্যবাদ।
          </blockquote>
          <p className="text-sm">In English: “{remind.name.split(' ')[0]}, your balance at {shopName} is {money(remind.balance)}. Please pay when convenient. Thank you.”</p>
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

/** New baki for a customer, or a new customer's first entry in the khata. */
function BakiForm({ account, onSave }: { account: LedgerAccount | null; onSave: (customer: BakiCustomer, amount: number, note: string, due: string) => string | null }) {
  const { t, language } = useLanguage();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [due, setDue] = useState(BAKI_DUE);
  const [error, setError] = useState('');
  const keepsEarlier = !!account && account.balance > 0 && account.due !== '—' && account.due < due;
  return (
    <form className="grid gap-4" noValidate onSubmit={e => {
      e.preventDefault();
      setError(onSave(account ? { id: account.id } : { name, phone }, Number(amount), note, due) ?? '');
    }}>
      {account ? <p>{language === 'bn' ? `${account.name}-এর এখনকার বাকি ` : `${account.name} owes `}<strong>{money(account.balance)}</strong>{language === 'bn' ? '।' : ' now.'}</p> : <div className="form-grid">
        <label className="field">{t("Customer name")}<input className="input" required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="field">{t("Mobile number")}<input className="input" type="tel" inputMode="tel" required maxLength={16} value={phone} onChange={e => setPhone(e.target.value)} placeholder="01712-345678" /></label>
      </div>}
      <div className="form-grid">
        <label className="field">{t("Amount on baki (৳)")}<input className="input" type="number" inputMode="numeric" min={1} step={1} required value={amount} onChange={e => setAmount(e.target.value)} /></label>
        <label className="field">{t("Due")}<input className="input" type="date" required value={due} onChange={e => setDue(e.target.value || BAKI_DUE)} /></label>
        <label className="field span-2">{t("What they took")}<input className="input" maxLength={80} value={note} onChange={e => setNote(e.target.value)} placeholder={t("Rice 5 kg, oil")} /></label>
      </div>
      {keepsEarlier && <p className="note">{language === 'bn' ? `আগের তারিখ ${formatDate(account.due)} থাকবে, তাই দেরির হিসাব লুকাবে না।` : `The earlier due date, ${formatDate(account.due)}, stays, so a late balance stays late.`}</p>}
      <p className="min-h-[1lh] text-sm" role="alert">{error && <span className="error-text">{t(error)}</span>}</p>
      <button type="submit" className="btn btn--primary justify-self-start">{account ? t("Add baki") : t("Open khata")}</button>
    </form>
  );
}
