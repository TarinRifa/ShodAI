'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { Bike, Check, MapPinned, X } from 'lucide-react';
import { AssignRiderDialog, DeliveryTag, TrackPanel } from '@/components/delivery';
import { otp, shopStop } from '@/lib/delivery';
import { Dialog, Empty, PageHead, ReturnNote, Tile } from '@/components/ui';
import { atRisk, money, transferPrice } from '@/lib/logic';
import { nearbyRequests, OWN_SHOP_ID, shops } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

export default function StockBridge() {
  const { t, language } = useLanguage();
  const { products, batches, stockOf, requests, addRequest, cancelRequest, transferDrafts, saveTransfer, removeTransfer, notify, deliveries, openTransferJob } = useDemo();
  const [assignId, setAssignId] = useState<string | null>(null);
  const [trackId, setTrackId] = useState<string | null>(null);
  const assigning = deliveries.find(d => d.id === assignId) ?? null;
  const tracking = deliveries.find(d => d.id === trackId) ?? null;
  /** The delivery job for a request, sent by us (nearby) or to us (mine). */
  const jobFor = (requestId: string, mine: boolean) => deliveries.find(d => d.requestId === requestId && d.status !== 'cancelled' && (mine ? d.requesterShopId === OWN_SHOP_ID : d.shopId === OWN_SHOP_ID));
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
        <div className="stagger grid gap-3">
              {nearbyRequests.map(r => {
                const shop = shops.find(s => s.id === r.shopId)!;
                const p = products.find(x => x.id === r.productId)!;
                const accepted = transferDrafts.find(row => row.id === `${row.batchId}:${r.id}`);
                const available = batches.filter(batch => batch.productId === r.productId).map(batch => {
                  const reserved = transferDrafts.filter(row => row.batchId === batch.id).reduce((sum, row) => sum + row.quantity, 0);
                  return { batch, spare: Math.max(0, atRisk(batch) - reserved) };
                }).find(item => item.spare > 0);
                const spare = available?.spare ?? 0;
                const declined = r.status === 'declined';
                const short = !declined && !accepted && spare < r.quantity;
                return (
                  <details key={r.id} className="card group overflow-hidden">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <span className="flex items-center gap-3"><Tile product={p} small /><span>
                        <strong className="block">{t(p.name)} · {language === 'bn' ? `চাওয়া হয়েছে ${r.quantity} ${t(p.unit)}` : `${r.quantity} requested`}</strong>
                        <span className="muted text-sm">{shop.name} · {shop.area} · {shop.distanceKm} {t("km")}</span>
                      </span></span>
                      <span className="flex items-center gap-3">
                        {accepted && <span className="tag tone-leaf">{t("Accepted by you")}</span>}
                        {declined && <span className="tag"><X size={12} aria-hidden="true" />{language === 'bn' ? 'প্রত্যাখ্যাত' : 'Declined'}</span>}
                        {short && <span className="tag tone-accent">{language === 'bn' ? 'যথেষ্ট মজুত নেই' : 'Not enough stock'}</span>}
                        <span className="btn"><span className="group-open:hidden">{t("Open request")}</span><span className="hidden group-open:inline">{t("Close details")}</span></span>
                      </span>
                    </summary>
                    <div className="border-t border-rule px-5 py-4">
                      <dl className="mb-4 flex flex-wrap gap-x-10 gap-y-2 text-sm">
                        <div><dt className="muted">{t("Your spare stock")}</dt><dd className="font-semibold">{spare} {t("units")}</dd></div>
                        <div><dt className="muted">{t("Transfer price per unit")}</dt><dd className="font-semibold">{accepted ? money(accepted.unitPrice) : available ? money(transferPrice(available.batch)) : '—'}</dd></div>
                      </dl>
                      {available && <div className="-mt-2 mb-4"><ReturnNote batch={available.batch} /></div>}
                      {declined ? (
                        <p className="note">{language === 'bn' ? 'আপনি এই অনুরোধ ফিরিয়ে দিয়েছেন।' : 'You declined this request.'}</p>
                      ) : accepted ? (
                        <div className="grid justify-items-start gap-1">
                          <span className="tag tone-leaf"><Check size={14} aria-hidden="true" />{t("Accepted by you")}</span>
                          <p className="note">{language === 'bn' ? `${r.quantity}টির মধ্যে ${accepted.quantity}টি রাখা হয়েছে। হস্তান্তরের খসড়া সেভ আছে।` : `${accepted.quantity} of ${r.quantity} units reserved · Transfer draft`}</p>
                          {(() => {
                            const job = jobFor(r.id, false);
                            if (job && job.status !== 'new') return (
                              <div className="mt-1 flex flex-wrap items-center gap-2"><DeliveryTag delivery={job} /><button type="button" className="btn" onClick={() => setTrackId(job.id)}><MapPinned size={15} aria-hidden="true" />{job.status === 'delivered' ? t('View delivery') : t('Track rider')}</button></div>
                            );
                            return (
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                <button type="button" className="btn btn--dark" onClick={() => setAssignId(job?.id ?? openTransferJob({
                                  shopId: OWN_SHOP_ID, from: shopStop(OWN_SHOP_ID), to: shopStop(shop.id), requestId: r.id, requesterShopId: shop.id,
                                  items: [{ name: p.name, qty: accepted.quantity }], amount: accepted.quantity * accepted.unitPrice, fee: 20, payment: 'StockBridge settlement', collect: 0, otp: otp(),
                                  coldChain: p.category === 'Dairy & eggs' || p.category === 'Meat & fish' || p.category === 'Frozen',
                                }))}><Bike size={15} aria-hidden="true" />{t('Send with a rider')}</button>
                                {!job && <button type="button" className="btn btn--quiet" onClick={() => notify(removeTransfer(accepted.id)
                                  ? 'Acceptance undone. Your reserved units are available again.' : 'Could not undo acceptance.')}>{t("Undo acceptance")}</button>}
                              </div>
                            );
                          })()}
                        </div>
                      ) : (
                        <div className="grid justify-items-start gap-1">
                          <button type="button" className="btn btn--dark" disabled={short} onClick={() => {
                            if (!available) return;
                            const { batch } = available;
                            const saved = saveTransfer({ id: `${batch.id}:${r.id}`, batchId: batch.id, shopId: shop.id, productName: p.name, quantity: r.quantity, unitPrice: transferPrice(batch) });
                            notify(saved ? `Accepted ${r.quantity} units for ${shop.name}. Transfer draft saved.` : 'Could not reserve these units. Check available stock.');
                          }}>{language === 'bn' ? `${r.quantity}টি দিতে রাজি` : `Accept all ${r.quantity}`}</button>
                          {short && <p className="note">{language === 'bn' ? `বাড়তি আছে ${spare}টি, চাওয়া হয়েছে ${r.quantity}টি। তাই গ্রহণ করা যাচ্ছে না।` : `You have ${spare} spare and they asked for ${r.quantity}, so this cannot be accepted.`}</p>}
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
          <ul className="stagger m-0 grid list-none gap-3 p-0">
            {requests.map(r => {
              const helper = shops.find(s => s.id === r.shopId)?.name;
              const bn = language === 'bn';
              const tag = {
                open: { tone: 'tone-accent', text: bn ? 'অপেক্ষমাণ' : 'Pending' },
                accepted: { tone: 'tone-leaf', text: bn ? 'গৃহীত' : 'Accepted' },
                declined: { tone: '', text: bn ? 'প্রত্যাখ্যাত' : 'Declined' },
                cancelled: { tone: '', text: t('Cancelled') },
              }[r.status];
              return (
                <li key={r.id} className="card lift flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <strong>{t(r.productName)}</strong>
                    <p className="muted text-sm">{t("Quantity requested ·")} {r.quantity} ({t(r.unit)})</p>
                    {r.status === 'accepted' && r.acceptedQty && r.unitPrice && <p className="num mt-1 text-sm">{bn
                      ? `${helper} দেবে ${r.acceptedQty}টি, প্রতিটি ${money(r.unitPrice)}। ${helper}-কে দিতে হবে ${money(r.acceptedQty * r.unitPrice)}।`
                      : `${helper} is sending ${r.acceptedQty} of ${r.quantity} at ${money(r.unitPrice)} each. You pay ${helper} ${money(r.acceptedQty * r.unitPrice)}.`}</p>}
                    {r.status === 'accepted' && (() => {
                      const job = jobFor(r.id, true);
                      if (!job) return <p className="note mt-1">{t('Waiting for')} {helper} {t('to send it with a rider.')}</p>;
                      return <div className="mt-2 flex flex-wrap items-center gap-2"><DeliveryTag delivery={job} />{job.status === 'new' ? <span className="note">{helper} {t('is choosing a rider.')}</span>
                        : <button type="button" className="btn" onClick={() => setTrackId(job.id)}><MapPinned size={15} aria-hidden="true" />{job.status === 'delivered' ? t('View delivery') : t('Track rider')}</button>}</div>;
                    })()}
                    {r.status === 'declined' && helper && <p className="mt-1 text-sm">{bn ? `${helper} অনুরোধটি ফিরিয়ে দিয়েছে।` : `${helper} turned this request down.`}</p>}
                  </div>
                  <span className="flex items-center gap-2">
                    <span className={`tag ${tag.tone}`}>{tag.text}</span>
                    {r.status === 'open' && <button type="button" className="btn" onClick={() => notify(cancelRequest(r.id) ? 'Request cancelled.' : 'Could not cancel request.')}>{t("Cancel request")}</button>}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>}

      <AssignRiderDialog delivery={assigning} open={!!assigning} onClose={() => setAssignId(null)} />
      <Dialog open={!!tracking} onClose={() => setTrackId(null)} title={tracking ? `${tracking.code} · ${tracking.from.name} → ${tracking.to.name}` : 'Track rider'} wide>
        {tracking && <TrackPanel delivery={tracking} showCode={tracking.requesterShopId === OWN_SHOP_ID} />}
      </Dialog>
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


