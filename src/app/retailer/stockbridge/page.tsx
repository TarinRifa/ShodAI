'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { Dialog, Empty, PageHead, Tile } from '@/components/ui';
import { atRisk, money, transferPrice } from '@/lib/logic';
import { nearbyRequests, shops } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

export default function StockBridge() {
  const { t, language } = useLanguage();
  const { products, batches, stockOf, requests, addRequest, cancelRequest, transferDrafts, saveTransfer, removeTransfer, notify } = useDemo();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'nearby' | 'mine'>('nearby');
  const [pid, setPid] = useState('');
  const [qty, setQty] = useState('');
  const chosen = products.find(p => p.id === pid);
  const amount = Number(qty);
  const valid = !!chosen && Number.isInteger(amount) && amount >= 1 && amount <= 10000;

  return (
    <>
      <PageHead title={t("StockBridge")} sub={t("Move surplus to nearby shops that are short, and ask them for what you need. Review incoming requests and track the stock you need.")}>
        <button type="button" className="btn btn--primary" onClick={() => setOpen(true)}>{t("Request stock")}</button>
      </PageHead>

      <div role="group" aria-label="Request lists" className="mb-5 flex flex-wrap gap-2">
        <button type="button" className="chip" aria-pressed={view === 'nearby'} onClick={() => setView('nearby')}>{t("Nearby requests ·")} {nearbyRequests.length}</button>
        <button type="button" className="chip" aria-pressed={view === 'mine'} onClick={() => setView('mine')}>{t("My requests ·")} {requests.length}</button>
      </div>
      {view === 'nearby' ? <section aria-label={t("Nearby requests")}>
        <div className="grid gap-3">
              {nearbyRequests.map(r => {
                const shop = shops.find(s => s.id === r.shopId)!;
                const p = products.find(x => x.id === r.productId)!;
                const accepted = transferDrafts.find(row => row.id === `${row.batchId}:${r.id}`);
                const available = batches.filter(batch => batch.productId === r.productId).map(batch => {
                  const reserved = transferDrafts.filter(row => row.batchId === batch.id).reduce((sum, row) => sum + row.quantity, 0);
                  return { batch, spare: Math.max(0, atRisk(batch) - reserved) };
                }).find(item => item.spare > 0);
                const spare = available?.spare ?? 0;
                const quantity = Math.min(spare, r.quantity);
                return (
                  <details key={r.id} className="card group overflow-hidden">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <span className="flex items-center gap-3"><Tile product={p} small /><span>
                        <strong className="block">{t(p.name)} · {language === 'bn' ? `চাওয়া হয়েছে ${r.quantity} ${t(p.unit)}` : `${r.quantity} requested`}</strong>
                        <span className="muted text-sm">{shop.name} · {shop.area} · {shop.distanceKm} {t("km")}</span>
                      </span></span>
                      <span className="flex items-center gap-3">
                        {accepted && <span className="tag tone-leaf">{t("Accepted by you")}</span>}
                        <span className="btn"><span className="group-open:hidden">{t("Open request")}</span><span className="hidden group-open:inline">{t("Close details")}</span></span>
                      </span>
                    </summary>
                    <div className="border-t border-rule px-5 py-4">
                      <dl className="mb-4 flex flex-wrap gap-x-10 gap-y-2 text-sm">
                        <div><dt className="muted">{t("Your spare stock")}</dt><dd className="font-semibold">{spare} {t("units")}</dd></div>
                        <div><dt className="muted">{t("Transfer price per unit")}</dt><dd className="font-semibold">{accepted ? money(accepted.unitPrice) : available ? money(transferPrice(available.batch)) : '—'}</dd></div>
                      </dl>
                      {accepted ? (
                        <div className="grid justify-items-start gap-1">
                          <span className="tag tone-leaf"><Check size={14} aria-hidden="true" />{t("Accepted by you")}</span>
                          <p className="note">{language === 'bn' ? `${r.quantity}টির মধ্যে ${accepted.quantity}টি রাখা হয়েছে। হস্তান্তরের খসড়া সেভ আছে।` : `${accepted.quantity} of ${r.quantity} units reserved · Transfer draft`}</p>
                          <button type="button" className="btn btn--quiet" onClick={() => notify(removeTransfer(accepted.id)
                            ? 'Acceptance undone. Your reserved units are available again.' : 'Could not undo acceptance.')}>{t("Undo acceptance")}</button>
                        </div>
                      ) : (
                        <div className="grid justify-items-start gap-1">
                          {available ? <button type="button" className="btn btn--dark" onClick={() => {
                            const { batch } = available;
                            const saved = saveTransfer({ id: `${batch.id}:${r.id}`, batchId: batch.id, shopId: shop.id, productName: p.name, quantity, unitPrice: transferPrice(batch) });
                            notify(saved ? `Accepted ${quantity} units for ${shop.name}. Transfer draft saved.` : 'Could not reserve these units. Check available stock.');
                          }}>{language === 'bn' ? `${r.quantity}টির মধ্যে ${quantity}টি দিতে রাজি` : `Accept ${quantity} of ${r.quantity}`}</button> : <span className="note">{t("No spare stock to offer")}</span>}
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
        </div>
        <p className="note mt-3">{t("Spare = units at risk of expiring unsold. Priced at cost plus 12.5%.")}</p>
      </section>

      : <section aria-labelledby="mine-title">
        <h2 id="mine-title" className="section-title mb-3">{t("My requests")}</h2>
        {requests.length === 0 ? (
          <Empty title={t("You have not asked nearby shops for anything yet.")}>
            <button type="button" className="btn" onClick={() => setOpen(true)}>{t("Request stock")}</button>
          </Empty>
        ) : (
          <ul className="m-0 grid list-none gap-3 p-0">
            {requests.map(r => (
              <li key={r.id} className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div><strong>{t(r.productName)}</strong><p className="muted text-sm">{t("Quantity requested ·")} {r.quantity} ({t(r.unit)})</p></div>
                <span className="flex items-center gap-2">
                  <span className={`tag ${r.status === 'open' ? 'tone-leaf' : ''}`}>{r.status === 'open' ? t('Awaiting offers') : t('Cancelled')}</span>
                  {r.status === 'open' && <button type="button" className="btn" onClick={() => notify(cancelRequest(r.id) ? 'Request cancelled.' : 'Could not cancel request.')}>{t("Cancel request")}</button>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>}

      <Dialog open={open} onClose={() => setOpen(false)} title={t("Request stock")}>
        <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          if (!valid) return;
          if (!addRequest(chosen!.name, chosen!.unit, amount)) {
            notify('Could not save your request. Try again.');
            return;
          }
          setView('mine');
          setOpen(false); setPid(''); setQty('');
          notify('Saved to My requests.');
        }}>
          <label className="field">{t("Product")}
            <select className="input" required value={pid} onChange={e => setPid(e.target.value)}>
              <option value="">{t("Choose a product")}</option>
              {products.map(p => <option key={p.id} value={p.id}>{t(p.name)}, {p.pack} ({stockOf(p.id)} in stock)</option>)}
            </select>
          </label>
          <label className="field">{t("Quantity")}{chosen ? (language === 'bn' ? ` (${t(chosen.unit)})` : ` in ${chosen.unit}s`) : ''}
            <input className="input" type="number" inputMode="numeric" min={1} max={10000} step={1} required value={qty} onChange={e => setQty(e.target.value)} placeholder="12" />
            <small>{qty && !valid ? 'A whole number from 1 to 10,000.' : ''}</small>
          </label>
          <button type="submit" className="btn btn--primary justify-self-start" disabled={!valid}>{t("Add request")}</button>
        </form>
      </Dialog>
    </>
  );
}


