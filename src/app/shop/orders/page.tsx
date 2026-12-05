'use client';

import { useLanguage } from '@/components/language';

import Link from 'next/link';
import { useState } from 'react';
import { CircleCheck, Star } from 'lucide-react';
import { TrackPanel, useNow } from '@/components/delivery';
import { Empty, PageHead } from '@/components/ui';
import { clock, liveState } from '@/lib/delivery';
import { money } from '@/lib/logic';
import { useDemo } from '@/lib/store';
import type { Delivery, Rider } from '@/lib/types';

export default function MyOrders() {
  const { t } = useLanguage();
  const { account, deliveries, riders, cancelOrder, notify } = useDemo();
  const now = useNow();
  const [rated, setRated] = useState<Record<string, number>>({});
  if (!account) return null;
  const mine = deliveries.filter(d => d.kind === 'order' && d.customerEmail === (account.from ?? account.email)).sort((a, b) => b.createdAt - a.createdAt);
  const open = mine.filter(d => d.status !== 'delivered' && d.status !== 'cancelled');
  const past = mine.filter(d => d.status === 'delivered' || d.status === 'cancelled');

  return (
    <>
      <PageHead title="My orders" sub="Follow your rider live from the shop to your door. Give the hand-over code only when the bag is in your hands." />
      {open.length === 0 ? (
        <Empty title={t('No order on the way.')}>
          <p className="muted text-sm">{t('Add groceries, open the basket and choose home delivery at checkout.')}</p>
          <Link className="btn btn--primary" href="/shop">{t('Start shopping')}</Link>
        </Empty>
      ) : (
        <div className="grid gap-6">
          {open.map(d => {
            const rider = riders.find(r => r.id === d.riderId);
            return (
              <section key={d.id} className="order-track" aria-labelledby={`h-${d.id}`}>
                <header className="order-track__head">
                  <div>
                    <p className="muted text-sm">{d.code} · {d.from.name} · {clock(d.createdAt)}</p>
                    <h2 id={`h-${d.id}`} className="order-track__title">{headline(d, rider, now, t)}</h2>
                  </div>
                  {(d.status === 'new' || d.status === 'assigned') && (
                    <button type="button" className="btn btn--quiet" onClick={() => notify(cancelOrder(d.id) ?? 'Order cancelled. Nothing was charged.')}>{t('Cancel order')}</button>
                  )}
                </header>
                <TrackPanel delivery={d} showCode />
              </section>
            );
          })}
        </div>
      )}

      {past.length > 0 && (
        <section className="mt-10" aria-labelledby="past-title">
          <h2 id="past-title" className="section-title mb-3">{t('Earlier orders')}</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            {past.map(d => {
              const rider = riders.find(r => r.id === d.riderId);
              return (
                <li key={d.id} className="card flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <span className="flex items-center gap-3">
                    <CircleCheck size={20} className={d.status === 'delivered' ? 'text-[var(--color-leaf)]' : 'text-[var(--color-faint)]'} aria-hidden="true" />
                    <span>
                      <b className="block text-sm">{d.code} · {d.from.name} · {money(d.amount + d.fee)}</b>
                      <small className="muted">{d.status === 'cancelled' ? t('Cancelled') : `${t('Delivered')} ${d.deliveredAt ? clock(d.deliveredAt) : ''}${rider ? ` ${t('by')} ${rider.name}` : ''}`} · {d.items.map(i => `${t(i.name)} ×${i.qty}`).join(', ')}</small>
                    </span>
                  </span>
                  {d.status === 'delivered' && rider && (
                    <span className="stars" role="group" aria-label={`${t('Rate')} ${rider.name}`}>
                      {[1, 2, 3, 4, 5].map(n => (
                        <button key={n} type="button" aria-label={`${n} ${t('stars')}`} aria-pressed={(rated[d.id] ?? 0) >= n} onClick={() => { setRated(r => ({ ...r, [d.id]: n })); notify(`Thanks! You gave ${rider.name} ${n} star${n > 1 ? 's' : ''}.`); }}><Star size={18} /></button>
                      ))}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function headline(d: Delivery, rider: Rider | undefined, now: number, t: (s: string) => string) {
  const first = rider?.name.split(' ')[0] ?? '';
  const live = liveState(d, rider, now || d.createdAt);
  switch (d.status) {
    case 'new': return `${d.from.name} ${t('is packing your order')} · ${t('finding the nearest rider')}`;
    case 'assigned': return `${t('Asking')} ${first} ${t('to deliver it')}`;
    case 'heading': return live.phase === 'at-shop' ? `${first} ${t('is collecting your order')}` : `${first} ${t('is heading to')} ${d.from.name}`;
    case 'picked': return live.phase === 'at-door' ? `${first} ${t('is at your door')}` : `${first} ${t('is on the way')} · ${live.etaMin} ${t('min')}`;
    default: return t('Delivered');
  }
}
