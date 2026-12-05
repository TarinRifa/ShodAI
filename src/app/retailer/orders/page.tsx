'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Clock, House, Radar, RotateCcw, Snowflake, Store } from 'lucide-react';
import { DeliveryTag, TrackPanel, useNow } from '@/components/delivery';
import { Empty, initials, PageHead } from '@/components/ui';
import { ago, ANSWER_WITHIN_MS, liveState, rankRiders, riderPay } from '@/lib/delivery';
import { money } from '@/lib/logic';
import { OWN_SHOP_ID } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Delivery } from '@/lib/types';

type View = 'rider' | 'moving' | 'incoming' | 'done';

export default function Orders() {
  const { t } = useLanguage();
  const { deliveries, riders, riderState, notify, resetDeliveries } = useDemo();
  const now = useNow();
  const [view, setView] = useState<View>('rider');
  const [picked, setPicked] = useState<string | null>(null);

  const outgoing = deliveries.filter(d => d.shopId === OWN_SHOP_ID);
  const lists: Record<View, Delivery[]> = {
    rider: outgoing.filter(d => d.status === 'new' || d.status === 'assigned'),
    moving: outgoing.filter(d => d.status === 'heading' || d.status === 'picked'),
    incoming: deliveries.filter(d => d.requesterShopId === OWN_SHOP_ID && d.status !== 'cancelled'),
    done: outgoing.filter(d => d.status === 'delivered' || d.status === 'cancelled'),
  };
  const list = [...lists[view]].sort((a, b) => b.createdAt - a.createdAt);
  const current = list.find(d => d.id === picked) ?? list[0];
  const free = riders.filter(r => riderState(r.id) === 'available');
  const tabs: [View, string][] = [['rider', 'Finding a rider'], ['moving', 'Out for delivery'], ['incoming', 'Incoming stock'], ['done', 'Done']];

  return (
    <>
      <PageHead title="Orders" sub="Home-delivery orders and StockBridge transfers. ShodAI sends each job to the nearest free rider, and you follow them live until the goods are handed over.">
        <span className="riders-free" title={free.map(r => r.name).join(', ')}>
          <span className="riders-free__faces" aria-hidden="true">{free.slice(0, 3).map(r => <span key={r.id} className="avatar">{initials(r.name)}</span>)}</span>
          <b className="num">{free.length}</b> {t(free.length === 1 ? 'rider free now' : 'riders free now')}
        </span>
      </PageHead>

      <div role="group" aria-label={t('Order lists')} className="mb-5 flex flex-wrap gap-2">
        {tabs.map(([v, label]) => (
          <button key={v} type="button" className="chip" aria-pressed={view === v} onClick={() => { setView(v); setPicked(null); }}>
            {t(label)} · {lists[v].length}{v === 'rider' && lists.rider.some(d => d.status === 'new') && <span className="chip-alert" aria-hidden="true" />}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty title={{ rider: 'Every order has a rider on the way.', moving: 'Nothing is out for delivery right now.', incoming: 'No stock is on its way to you.', done: 'No finished deliveries yet.' }[view]} />
      ) : (
        <div className="dispatch">
          <ul className="dispatch__list" aria-label={t('Orders')}>
            {list.map(d => {
              const rider = riders.find(r => r.id === d.riderId);
              const live = liveState(d, rider, now || d.createdAt);
              return (
                <li key={d.id}>
                  <button type="button" className="order-card" aria-current={current?.id === d.id} onClick={() => setPicked(d.id)}>
                    <span className="order-card__icon" data-kind={d.kind} aria-hidden="true">{d.kind === 'order' ? <House size={16} /> : view === 'incoming' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2"><b>{d.code}</b><DeliveryTag delivery={d} live={live} />{d.coldChain && <Snowflake size={13} className="text-[#2B6A86]" aria-label={t('Keep cold')} />}</span>
                      <span className="block truncate text-sm">{view === 'incoming' ? `${t('From')} ${d.from.name}` : d.to.name} · {d.items.map(i => `${t(i.name)} ×${i.qty}`).join(', ')}</span>
                      <small className="muted"><Clock size={11} aria-hidden="true" className="inline align-[-1px]" /> {now ? t(ago(d.createdAt, now)) : ''}{rider ? ` · ${rider.name}` : ''}</small>
                    </span>
                    <b className="num text-sm">{money(d.amount)}</b>
                  </button>
                </li>
              );
            })}
          </ul>

          {current && (
            <section className="dispatch__detail" aria-labelledby="detail-title">
              <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="muted text-sm">{current.kind === 'order' ? t('Home delivery') : t('StockBridge transfer')} · {current.payment}</p>
                  <h2 id="detail-title" className="section-title">{current.code} · {current.from.name} → {current.to.name}</h2>
                  <p className="muted text-sm">{current.to.address}</p>
                </div>
              </header>

              {current.shopId === OWN_SHOP_ID && (current.status === 'new' || current.status === 'assigned') && <Matching delivery={current} now={now} />}
              <TrackPanel delivery={current} showCode={current.requesterShopId === OWN_SHOP_ID} />
              {current.shopId === OWN_SHOP_ID && current.status !== 'delivered' && current.status !== 'cancelled' && (
                <p className="note mt-3"><Store size={12} aria-hidden="true" className="inline align-[-1px]" /> {t('The rider shows the order code')} <b>{current.code}</b> {t('at your counter. The receiver gives them a 4-digit code to finish the delivery.')}</p>
              )}
            </section>
          )}
        </div>
      )}

      <p className="mt-8"><button type="button" className="btn btn--quiet" onClick={() => { resetDeliveries(); setPicked(null); notify('Delivery demo restarted.'); }}><RotateCcw size={14} aria-hidden="true" />{t('Restart the delivery demo')}</button></p>
    </>
  );
}

/** How ShodAI is matching this job: the nearest free riders, who was asked, and who was passed over. */
function Matching({ delivery: d, now }: { delivery: Delivery; now: number }) {
  const { t, language } = useLanguage();
  const { deliveries, riders, online } = useDemo();
  const rider = riders.find(r => r.id === d.riderId);
  const ranked = rankRiders(d, riders, deliveries, online, now || d.createdAt).filter(x => x.rider.id !== d.riderId).slice(0, 3);
  const left = d.assignedAt && now ? Math.max(0, Math.ceil((d.assignedAt + ANSWER_WITHIN_MS - now) / 1000)) : 0;
  const name = (id: string) => riders.find(r => r.id === id)?.name ?? id;
  const passed = [...d.declinedBy.map(id => `${name(id)} (${t('declined')})`), ...(d.missedBy ?? []).map(id => `${name(id)} (${t('no answer')})`)];
  return (
    <div className="assign-hint" aria-live="polite">
      <Radar size={28} aria-hidden="true" className={d.status === 'new' ? 'animate-pulse' : ''} />
      <div className="min-w-0">
        {d.status === 'assigned' && rider ? (
          <>
            <b>{language === 'bn' ? `ShodAI সবচেয়ে কাছের ফ্রি রাইডার ${rider.name}-কে বেছে নিয়েছে (${d.matchKm ?? '–'} কিমি দূরে)।` : `ShodAI matched ${rider.name}, the nearest free rider (${d.matchKm ?? '–'} km from your shop).`}</b>
            <p className="muted text-sm">{t('Waiting for them to accept.')} {left > 0 ? `${t('If there is no answer in')} ${left} ${t('s, it goes to the next nearest rider.')}` : ''} {t('Pack the order meanwhile.')}</p>
          </>
        ) : (
          <>
            <b>{ranked.length > 0 ? t('Finding the nearest free rider…') : t('No rider is free right now.')}</b>
            <p className="muted text-sm">{ranked.length > 0 ? t('ShodAI picks the rider with the shortest street distance to your shop.') : t('ShodAI will match one as soon as a rider comes online or finishes a job.')} {t('The rider earns')} {money(riderPay(d))}.</p>
          </>
        )}
        {ranked.length > 0 && (
          <p className="mt-1 text-sm">{d.status === 'assigned' ? t('Next in line:') : t('Nearest free riders:')} {ranked.map(x => `${x.rider.name} · ${x.km} ${t('km')}`).join(', ')}</p>
        )}
        {passed.length > 0 && <p className="mt-1 text-sm text-[var(--color-accent-deep)]">{t('Passed over:')} {passed.join(', ')}.</p>}
      </div>
    </div>
  );
}
