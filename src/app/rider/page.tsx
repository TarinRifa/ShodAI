'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { ArrowRight, Banknote, Check, CircleCheck, KeyRound, MapPin, Navigation, Package, Phone, Power, Radar, Snowflake, Star, Store, Wallet, X } from 'lucide-react';
import { LiveMap, useNow, vehicleIcon } from '@/components/delivery';
import { ANSWER_WITHIN_MS, clock, legKm, liveState, riderPay } from '@/lib/delivery';
import { money } from '@/lib/logic';
import { OWN_SHOP_ID } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Delivery, Rider } from '@/lib/types';

/** What a rider had already earned today before this browser's demo began. */
const EARLIER = { pay: 210, trips: 4 };

export default function RiderHome() {
  const { t } = useLanguage();
  const { account, riderId, riders, deliveries, riderState, setOnline, notify } = useDemo();
  const now = useNow();
  const me = riders.find(r => r.id === riderId);
  if (!account || !riderId || !me) return null;
  const state = riderState(riderId);
  const mine = deliveries.filter(d => d.riderId === riderId);
  const requests = mine.filter(d => d.status === 'assigned');
  const active = mine.find(d => d.status === 'heading' || d.status === 'picked');
  const done = mine.filter(d => d.status === 'delivered').sort((a, b) => (b.deliveredAt ?? 0) - (a.deliveredAt ?? 0));
  const isSample = riderId === 'rafiq@shodai.local';
  const earned = done.reduce((t, d) => t + riderPay(d), 0) + (isSample ? EARLIER.pay : 0);
  const trips = done.length + (isSample ? EARLIER.trips : 0);
  const cash = done.filter(d => d.collect > 0).reduce((t, d) => t + d.collect, 0);
  const online = state !== 'offline';
  const hour = new Date(now || Date.now()).getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const Icon = vehicleIcon[me.vehicle];

  function toggle() {
    const problem = setOnline(!online);
    notify(problem ?? (online ? 'You are offline. You will not get new requests.' : 'You are online. You will get pickups when you are the nearest free rider.'));
  }

  return (
    <>
      <section className="rider-hero on-night" data-online={online} aria-labelledby="rider-title">
        <div className="rider-hero__main">
          <p className="rider-hero__kicker"><Icon size={16} aria-hidden="true" />{t(me.vehicle)}{me.plate ? ` · ${me.plate}` : ''}</p>
          <h1 id="rider-title">{t(greet)}, {account.name.split(' ')[0]}.</h1>
          <p className="rider-hero__lead">{active ? t('You have a delivery in progress. Your live location is shared with the shop and the receiver.')
            : online ? t('You are online. Shops near you can send you pickup requests.')
            : t('You are offline. Go online when you are free to take deliveries.')}</p>
          <button type="button" className="power" aria-pressed={online} onClick={toggle} disabled={!!active && online}>
            <span className="power__knob"><Power size={18} aria-hidden="true" /></span>
            <span className="power__text"><b>{online ? t('Online') : t('Offline')}</b><small>{online ? (active ? t('On a delivery') : t('Tap to go offline')) : t('Tap to go online')}</small></span>
          </button>
        </div>
        <dl className="rider-stats">
          <div><dt><Wallet size={14} aria-hidden="true" />{t('Earned today')}</dt><dd className="num">{money(earned)}</dd></div>
          <div><dt><Package size={14} aria-hidden="true" />{t('Trips today')}</dt><dd className="num">{trips}</dd></div>
          <div><dt><Banknote size={14} aria-hidden="true" />{t('Cash in hand')}</dt><dd className="num">{money(cash)}</dd></div>
          <div><dt><Star size={14} aria-hidden="true" />{t('Rating')}</dt><dd className="num">{me.rating.toFixed(1)}</dd></div>
        </dl>
      </section>

      {requests.length > 0 && (
        <section className="mb-8" aria-labelledby="req-title">
          <h2 id="req-title" className="section-title mb-3 flex items-center gap-2"><span className="live-dot" aria-hidden="true" />{t('Pickup requests')} · {requests.length}</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {requests.map(d => <RequestCard key={d.id} delivery={d} me={me} now={now} />)}
          </div>
        </section>
      )}

      {active ? <ActiveJob delivery={active} me={me} now={now} />
        : requests.length === 0 && (
          <section className="rider-wait" data-online={online} aria-live="polite">
            {online ? <>
              <span className="rider-wait__radar" aria-hidden="true"><Radar size={30} /></span>
              <div>
                <h2>{t('Waiting for pickup requests')}</h2>
                <p className="muted">{t('Shops near')} {account.area ?? 'Mohammadpur'} {t('can reach you. When you are the nearest free rider to a shop with a job, the request shows here.')}</p>
              </div>
            </> : <>
              <span className="rider-wait__radar" aria-hidden="true"><Power size={28} /></span>
              <div>
                <h2>{t('You are offline')}</h2>
                <p className="muted">{t('You get no requests while you are offline. Go online when you are ready to ride.')}</p>
                <button type="button" className="btn btn--primary mt-3" onClick={toggle}><Power size={16} aria-hidden="true" />{t('Go online')}</button>
              </div>
            </>}
          </section>
        )}

      <section className="mt-10" aria-labelledby="done-title">
        <h2 id="done-title" className="section-title mb-3">{t('Completed today')}</h2>
        {done.length === 0 ? <p className="muted">{t('No deliveries yet today.')}</p> : (
          <ul className="m-0 grid list-none gap-2 p-0">
            {done.map(d => (
              <li key={d.id} className="card flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <span className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--color-leaf-soft)] text-[var(--color-leaf-deep)]"><CircleCheck size={18} aria-hidden="true" /></span>
                  <span><b className="block text-sm">{d.from.name} → {d.to.name}</b><small className="muted">{d.code} · {d.deliveredAt ? clock(d.deliveredAt) : ''}{d.collect > 0 ? ` · ${t('collected')} ${money(d.collect)}` : ''}</small></span>
                </span>
                <b className="num text-[var(--color-leaf-deep)]">+{money(riderPay(d))}</b>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function RequestCard({ delivery: d, me, now }: { delivery: Delivery; me: Rider; now: number }) {
  const { t } = useLanguage();
  const { respond, notify } = useDemo();
  const live = liveState(d, me, now || d.createdAt);
  const left = d.assignedAt && now ? Math.max(0, Math.ceil((d.assignedAt + ANSWER_WITHIN_MS - now) / 1000)) : 0;
  return (
    <article className="req-card">
      <header className="req-card__head">
        <span className={`tag ${d.kind === 'transfer' ? 'tone-leaf' : 'tone-accent'}`}>{d.kind === 'transfer' ? t('Shop-to-shop transfer') : t('Home delivery')}</span>
        <span className="muted text-xs">{d.code}{left > 0 ? ` · ${t('Accept within')} ${left}s` : ''}</span>
      </header>
      <div className="req-card__pay"><small>{t('You earn')}</small><b className="num">{money(riderPay(d))}</b></div>
      <ol className="req-route">
        <li><Store size={15} aria-hidden="true" /><span><b>{d.from.name}</b><small>{d.from.address}</small></span></li>
        <li><MapPin size={15} aria-hidden="true" /><span><b>{d.to.name}</b><small>{d.to.address}</small></span></li>
      </ol>
      <p className="req-card__facts">
        <span><Navigation size={13} aria-hidden="true" /> {(live.km + legKm(d.from, d.to)).toFixed(1)} {t('km total')}</span>
        <span><Package size={13} aria-hidden="true" /> {d.items.reduce((n, i) => n + i.qty, 0)} {t('items')}</span>
        {d.collect > 0 && <span><Banknote size={13} aria-hidden="true" /> {t('Collect')} {money(d.collect)}</span>}
        {d.coldChain && <span className="text-[#2B6A86]"><Snowflake size={13} aria-hidden="true" /> {t('Keep cold')}</span>}
      </p>
      <LiveMap delivery={d} rider={me} live={live} compact />
      <div className="flex gap-2">
        <button type="button" className="btn btn--primary btn--lg flex-1" onClick={() => notify(respond(d.id, true) ?? `Accepted. Head to ${d.from.name}. Your live location is now shared.`)}><Check size={18} aria-hidden="true" />{t('Accept')}</button>
        <button type="button" className="btn btn--lg" onClick={() => notify(respond(d.id, false) ?? 'Declined. ShodAI will send it to the next nearest rider.')}><X size={18} aria-hidden="true" />{t('Decline')}</button>
      </div>
    </article>
  );
}

function ActiveJob({ delivery: d, me, now }: { delivery: Delivery; me: Rider; now: number }) {
  const { t } = useLanguage();
  const { markPicked, completeDelivery, notify } = useDemo();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const live = liveState(d, me, now || d.createdAt);
  const toShop = d.status === 'heading';
  const stop = toShop ? d.from : d.to;
  const arrived = live.phase === 'at-shop' || live.phase === 'at-door';
  const tel = (p?: string) => p ? `tel:${p.replace(/[^\d+]/g, '')}` : undefined;
  return (
    <section className="job" aria-labelledby="job-title">
      <div className="job__map">
        <LiveMap delivery={d} rider={me} live={live} />
      </div>
      <div className="job__panel">
        <ol className="job-steps" aria-label={t('Delivery steps')}>
          <li data-state="done">{t('Accepted')}</li>
          <li data-state={toShop ? 'now' : 'done'}>{t('Collect')}</li>
          <li data-state={toShop ? 'later' : 'now'}>{t('Deliver')}</li>
        </ol>
        <p className="job__kicker">{toShop ? (arrived ? t('You have reached the shop') : t('Head to the shop')) : (arrived ? t('You are at the drop-off') : t('Deliver to'))}</p>
        <h2 id="job-title" className="job__title">{stop.name}</h2>
        <p className="muted text-sm">{stop.address}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {stop.phone && <a className="btn" href={tel(stop.phone)}><Phone size={15} aria-hidden="true" />{t('Call')} {toShop ? t('shop') : d.kind === 'transfer' ? t('shop') : t('customer')}</a>}
          {!arrived && <span className="tag tone-dark"><span className="live-dot" aria-hidden="true" />{live.etaMin} {t('min to go')}</span>}
        </div>

        <div className="job__box">
          <p className="text-sm font-semibold">{d.code} · {d.items.map(i => `${t(i.name)} ×${i.qty}`).join(', ')}</p>
          {d.coldChain && <p className="mt-1 flex items-center gap-1 text-sm text-[#2B6A86]"><Snowflake size={14} aria-hidden="true" />{t('Chilled items: keep them in the cool bag and deliver this first.')}</p>}
          {d.collect > 0 && <p className="mt-1 flex items-center gap-1 text-sm"><Banknote size={14} aria-hidden="true" />{t('Collect')} <b className="num">{money(d.collect)}</b> {t('in cash at the door.')}</p>}
        </div>

        {toShop ? (
          <div className="grid gap-2">
            <p className="note">{t('Show the order code')} <b>{d.code}</b> {t('at the counter. Check the items before you leave.')}</p>
            <button type="button" className="btn btn--primary btn--lg" onClick={() => notify(markPicked(d.id) ?? `Collected from ${d.from.name}. ${d.to.name} can see you are on the way.`)}>
              <Package size={18} aria-hidden="true" />{t('Collected from shop')} <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <form className="grid gap-2" onSubmit={e => { e.preventDefault(); const problem = completeDelivery(d.id, code); setError(problem ?? ''); if (!problem) { setCode(''); notify(`Delivered. ${money(riderPay(d))} added to today’s earnings.`); } }}>
            <label className="field"><span className="flex items-center gap-1"><KeyRound size={14} aria-hidden="true" />{t('Hand-over code from the receiver')}</span>
              <input className="input otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={code} onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }} placeholder="••••" aria-invalid={!!error} />
            </label>
            {d.kind === 'transfer' && d.requesterShopId !== OWN_SHOP_ID && <p className="note">{t('Demo: this shop is simulated, so its code is')} <b className="num">{d.otp}</b>.</p>}
            <p className="min-h-[1lh] text-sm" role="alert">{error && <span className="error-text">{t(error)}</span>}</p>
            <button type="submit" className="btn btn--primary btn--lg" disabled={code.length !== 4}><CircleCheck size={18} aria-hidden="true" />{t('Complete delivery')}</button>
          </form>
        )}
      </div>
    </section>
  );
}
