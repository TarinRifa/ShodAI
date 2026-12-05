'use client';

import { useLanguage } from '@/components/language';

import { useEffect, useState } from 'react';
import { Bike, Check, House, Lock, MapPin, Motorbike, Phone, Radio, Scooter, Snowflake, Star, Store, Truck } from 'lucide-react';
import { Dialog, initials } from './ui';
import { clock, liveState, onLand, riderPay, streetNear, type Live } from '@/lib/delivery';
import { money } from '@/lib/logic';
import { useDemo } from '@/lib/store';
import type { Delivery, MapPoint, Rider, Stop, VehicleType } from '@/lib/types';

export const vehicleIcon = { Bicycle: Bike, Motorbike, 'Electric scooter': Scooter, 'Rickshaw van': Truck } as const;

/** The current time, ticking every second on the client (0 during prerender). */
export function useNow(every = 1000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}

const pathD = (pts: MapPoint[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

/** The neighbourhood as a street map, with the shop, the drop and the rider moving between them. */
export function LiveMap({ delivery, rider, live, compact = false }: { delivery: Delivery; rider?: Rider; live: Live; compact?: boolean }) {
  const { t } = useLanguage();
  const Icon = vehicleIcon[rider?.vehicle ?? 'Motorbike'];
  const moving = live.phase === 'to-shop' || live.phase === 'to-door';
  const sharing = delivery.status === 'heading' || delivery.status === 'picked';
  const done = live.phase === 'done';
  const [ridden, ahead] = split(live.path, live.k);
  const next = delivery.status === 'heading' || delivery.status === 'assigned' || delivery.status === 'new' ? leg2(delivery) : null;
  return (
    <div className={`live-map ${compact ? 'live-map--compact' : ''}`} data-done={done}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <Streets />
        {next && <path className="lm-route lm-route--later" d={pathD(next)} />}
        {!done && <path className="lm-route lm-route--ahead" d={pathD(ahead)} />}
        <path className="lm-route lm-route--done" d={pathD(done ? live.path : ridden)} />
      </svg>
      <Pin at={delivery.from} kind="shop" label={delivery.from.name} />
      <Pin at={delivery.to} kind={delivery.kind === 'transfer' ? 'shop-to' : 'home'} label={delivery.kind === 'transfer' ? delivery.to.name : t('Drop-off')} />
      {rider && delivery.status !== 'new' && !done && (
        <span className="lm-rider" data-moving={moving} data-live={sharing} style={{ left: `${live.point.x}%`, top: `${live.point.y}%` }}>
          <span className="lm-rider__pulse" aria-hidden="true" />
          <span className="lm-rider__dot"><Icon size={compact ? 14 : 16} aria-hidden="true" /></span>
          {!compact && <span className="lm-rider__name">{rider.name.split(' ')[0]}</span>}
        </span>
      )}
      <div className="lm-hud">
        {sharing ? <span className="lm-live"><Radio size={13} aria-hidden="true" />{t('Live location')}</span>
          : done ? <span className="lm-live lm-live--done"><Check size={13} aria-hidden="true" />{t('Delivered')}</span>
          : <span className="lm-live lm-live--off">{delivery.status === 'assigned' ? (compact ? t('Accept to start sharing your location') : t('Waiting for the rider to accept')) : t('Waiting for a rider')}</span>}
        {sharing && <span className="lm-eta"><b className="num">{live.etaMin}</b> {t('min')}</span>}
      </div>
    </div>
  );
}
/** The sample neighbourhood: canal, parks, blocks and roads, drawn on a 0–100 grid. */
function Streets() {
  return <>
    <rect className="lm-water" x="0" y="0" width="9" height="100" />
    <rect className="lm-park" x="62" y="44" width="16" height="12" rx="2" />
    <rect className="lm-park" x="28" y="60" width="10" height="10" rx="2" />
    {[[12, 6, 18, 14], [38, 6, 18, 14], [64, 6, 26, 14], [12, 30, 18, 16], [38, 32, 18, 14], [86, 32, 12, 26], [12, 56, 12, 16], [42, 60, 18, 16], [64, 62, 10, 22], [82, 66, 16, 18], [26, 76, 10, 14], [42, 82, 18, 12]].map(([x, y, w, h], i) =>
      <rect key={i} className="lm-block" x={x} y={y} width={w} height={h} rx="1.6" />)}
    <path className="lm-road lm-road--main" d="M0 24H100M0 52H100M60 0V100M24 0V100" />
    <path className="lm-road" d="M0 80H100M34 0V100M80 0V100M0 96L100 2" />
  </>;
}

/** Tap the map (or use the arrow keys) to drop the pin where the rider should come. */
export function AddressPicker({ shop, value, onChange, fee, km }: { shop: Stop; value: MapPoint; onChange: (p: MapPoint) => void; fee: number; km: number }) {
  const { t } = useLanguage();
  const [dropped, setDropped] = useState(0);
  const move = (p: MapPoint) => { onChange(onLand(p)); setDropped(n => n + 1); };
  return (
    <div className="pick-map">
      <button type="button" className="live-map live-map--compact pick-map__area" aria-label={t('Delivery pin. Tap the map or use the arrow keys to move it.')}
        onClick={e => { if (e.detail === 0) return; const r = e.currentTarget.getBoundingClientRect(); move({ x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 }); }}
        onKeyDown={e => {
          const step: Record<string, [number, number]> = { ArrowUp: [0, -2], ArrowDown: [0, 2], ArrowLeft: [-2, 0], ArrowRight: [2, 0] };
          const d = step[e.key]; if (!d) return;
          e.preventDefault(); move({ x: value.x + d[0], y: value.y + d[1] });
        }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <Streets />
          <path className="lm-route lm-route--ahead" d={pathD([shop, { x: value.x, y: shop.y }, value])} />
        </svg>
        <Pin at={shop} kind="shop" label={shop.name} />
        <span key={dropped} className="lm-pin lm-pin--home pick-map__pin" style={{ left: `${value.x}%`, top: `${value.y}%` }}>
          <span className="lm-pin__head"><House size={14} aria-hidden="true" /></span>
          <span className="pick-map__shadow" aria-hidden="true" />
        </span>
        <span className="lm-hud"><span className="lm-live lm-live--off"><MapPin size={13} aria-hidden="true" />{t('Tap to set your delivery spot')}</span>
          <span className="lm-eta"><b className="num">{km.toFixed(1)}</b> {t('km')}</span></span>
      </button>
      <p className="pick-map__street"><MapPin size={14} aria-hidden="true" /><span><b>{streetNear(value)}</b><small>{fee === 0 ? t('Free delivery') : `${t('Delivery')} ${money(fee)}`} · {t('about')} {Math.max(5, Math.round(km / 18 * 60) + 4)} {t('min after pickup')}</small></span></p>
    </div>
  );
}

/** The part of a path already ridden at progress k, and the part still ahead. */
function split(pts: MapPoint[], k: number): [MapPoint[], MapPoint[]] {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  let left = Math.max(0, Math.min(1, k)) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (left <= lens[i] && lens[i] > 0) {
      const f = left / lens[i];
      const at = { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
      return [[...pts.slice(0, i + 1), at], [at, ...pts.slice(i + 1)]];
    }
    left -= lens[i];
  }
  return [pts, [pts[pts.length - 1]]];
}
const leg2 = (d: Delivery) => [d.from, { x: d.to.x, y: d.from.y }, d.to];

function Pin({ at, kind, label }: { at: MapPoint; kind: 'shop' | 'home' | 'shop-to'; label: string }) {
  const Icon = kind === 'home' ? House : Store;
  return (
    <span className={`lm-pin lm-pin--${kind}`} style={{ left: `${at.x}%`, top: `${at.y}%` }}>
      <span className="lm-pin__head"><Icon size={14} aria-hidden="true" /></span>
      <span className="lm-pin__label">{label}</span>
    </span>
  );
}

const steps = ['Placed', 'Rider assigned', 'Picked up', 'On the way', 'Delivered'] as const;
/** Index of the step a delivery has reached. */
function stepOf(d: Delivery, live: Live) {
  if (d.status === 'delivered') return 4;
  if (d.status === 'picked') return 3;
  return d.status === 'new' ? 0 : 1;
}

/** Order progress, newest step highlighted. */
export function DeliverySteps({ delivery, live }: { delivery: Delivery; live: Live }) {
  const { t } = useLanguage();
  const at = stepOf(delivery, live);
  const times = [delivery.createdAt, delivery.assignedAt, delivery.pickedAt, delivery.pickedAt, delivery.deliveredAt];
  const detail = [
    delivery.kind === 'order' ? t('The shop has your order') : t('Request approved'),
    delivery.status === 'assigned' ? t('Waiting for the rider to accept') : delivery.status === 'heading' ? (live.phase === 'at-shop' ? t('Rider is at the shop') : t('Rider is heading to the shop')) : '',
    '', live.phase === 'at-door' ? t('Rider is at the door') : '', '',
  ];
  return (
    <ol className="dsteps">
      {steps.map((s, i) => (
        <li key={s} data-state={i < at ? 'done' : i === at ? 'now' : 'later'}>
          <span className="dsteps__dot" aria-hidden="true">{i < at || delivery.status === 'delivered' ? <Check size={12} /> : null}</span>
          <span className="dsteps__text"><b>{t(s)}</b>{(i === at && detail[i]) ? <small>{detail[i]}</small> : null}</span>
          {i <= at && times[i] ? <time className="num">{clock(times[i]!)}</time> : null}
        </li>
      ))}
    </ol>
  );
}

/** The rider's face for whoever is waiting: name, vehicle, plate, rating and a call button. */
export function RiderCard({ rider, sharing }: { rider: Rider; sharing?: boolean }) {
  const { t } = useLanguage();
  const Icon = vehicleIcon[rider.vehicle];
  return (
    <div className="rider-card">
      <span className="rider-card__avatar" aria-hidden="true">{initials(rider.name)}<span className="rider-card__badge"><Icon size={12} /></span></span>
      <span className="min-w-0 flex-1">
        <b className="block">{rider.name}</b>
        <small className="muted block">{t(rider.vehicle)}{rider.plate ? ` · ${rider.plate}` : ''}</small>
        <small className="rider-card__meta"><Star size={12} aria-hidden="true" /> {rider.rating.toFixed(1)} · {rider.trips} {t('trips')}{sharing && <span className="rider-card__live"> · {t('Sharing location')}</span>}</small>
      </span>
      <a className="icon-btn tone-dark" href={`tel:${rider.phone.replace(/[^\d+]/g, '')}`} aria-label={`${t('Call')} ${rider.name}`}><Phone size={16} /></a>
    </div>
  );
}

/** Everything a waiting party needs: map, rider, steps and the hand-over code. */
export function TrackPanel({ delivery, showCode = false }: { delivery: Delivery; showCode?: boolean }) {
  const { t } = useLanguage();
  const { riders } = useDemo();
  const now = useNow();
  const rider = riders.find(r => r.id === delivery.riderId);
  const live = liveState(delivery, rider, now || delivery.createdAt);
  return (
    <div className="track">
      <LiveMap delivery={delivery} rider={rider} live={live} />
      <div className="track__side">
        {rider ? <RiderCard rider={rider} sharing={delivery.status === 'heading' || delivery.status === 'picked'} />
          : <p className="note">{delivery.kind === 'order' ? t('The shop will assign a rider in a moment.') : `${delivery.from.name} ${t('will assign a rider.')}`}</p>}
        {showCode && delivery.status !== 'delivered' && delivery.status !== 'cancelled' && (
          <div className="otp-show"><Lock size={16} aria-hidden="true" /><span>{t('Hand-over code')}<small>{t('Tell the rider only when the goods are in your hands.')}</small></span><b className="num">{delivery.otp}</b></div>
        )}
        <DeliverySteps delivery={delivery} live={live} />
        <dl className="track__facts">
          <div><dt>{t('Items')}</dt><dd>{delivery.items.map(i => `${t(i.name)} ×${i.qty}`).join(', ')}</dd></div>
          <div><dt>{delivery.collect > 0 ? t('Cash to pay the rider') : t('Payment')}</dt><dd className="num">{delivery.collect > 0 ? money(delivery.collect) : t(delivery.payment)}</dd></div>
          {delivery.coldChain && <div><dt><Snowflake size={13} aria-hidden="true" /> {t('Keep cold')}</dt><dd>{t('Chilled items: delivered first, in a cool bag')}</dd></div>}
        </dl>
      </div>
    </div>
  );
}

/** The shop picks who delivers; only riders who are online and free can take it. */
export function AssignRiderDialog({ delivery, open, onClose }: { delivery: Delivery | null; open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const { riders, riderState, assignRider, notify } = useDemo();
  const [pick, setPick] = useState('');
  if (!delivery) return <Dialog open={false} onClose={onClose} title="Assign a rider"><span /></Dialog>;
  const order = { available: 0, requested: 1, busy: 2, offline: 3 } as const;
  const list = riders.map(r => ({ r, state: riderState(r.id), km: Math.round(Math.hypot(r.base.x - delivery.from.x, r.base.y - delivery.from.y) * 0.03 * 10) / 10 }))
    .sort((a, b) => order[a.state] - order[b.state] || a.km - b.km);
  const free = list.filter(x => x.state === 'available').length;
  const chosen = list.find(x => x.r.id === pick && x.state === 'available');
  const label = { available: t('Available'), requested: t('Asked by another shop'), busy: t('On a delivery'), offline: t('Offline') };
  return (
    <Dialog open={open} onClose={() => { setPick(''); onClose(); }} title="Assign a rider">
      <p className="muted text-sm">{delivery.code} · {delivery.from.name} → {delivery.to.name} · {t('Pays the rider')} {money(riderPay(delivery))}</p>
      <p className="text-sm"><b className="num">{free}</b> {t(free === 1 ? 'rider free near' : 'riders free near')} {delivery.from.name}</p>
      <ul className="rider-pick" role="radiogroup" aria-label={t('Riders')}>
        {list.map(({ r, state, km }) => {
          const Icon = vehicleIcon[r.vehicle];
          const can = state === 'available';
          return (
            <li key={r.id}>
              <button type="button" role="radio" aria-checked={pick === r.id} disabled={!can} onClick={() => setPick(r.id)} data-state={state}>
                <span className="avatar" aria-hidden="true">{initials(r.name)}</span>
                <span className="min-w-0 flex-1 text-left">
                  <b className="block">{r.name}{delivery.declinedBy.includes(r.id) && <small className="muted"> · {t('declined before')}</small>}</b>
                  <small className="muted"><Icon size={12} aria-hidden="true" className="inline align-[-2px]" /> {t(r.vehicle)} · {km} {t('km away')} · ★ {r.rating.toFixed(1)}</small>
                </span>
                <span className="rider-state" data-state={state}>{label[state]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn--primary" disabled={!chosen} onClick={() => {
          const problem = assignRider(delivery.id, pick);
          notify(problem ?? `Request sent to ${chosen!.r.name}. You can track the rider once they accept.`);
          if (!problem) { setPick(''); onClose(); }
        }}>{chosen ? `${t('Send to')} ${chosen.r.name.split(' ')[0]}` : t('Choose an available rider')}</button>
        <span className="note">{t('Busy and offline riders cannot be assigned.')}</span>
      </div>
    </Dialog>
  );
}

/** A status pill for lists. */
export function DeliveryTag({ delivery, live }: { delivery: Delivery; live?: Live }) {
  const { t } = useLanguage();
  const text = {
    new: delivery.kind === 'order' ? t('Needs a rider') : t('Waiting for a rider'), assigned: t('Rider asked'),
    heading: live?.phase === 'at-shop' ? t('Rider at the shop') : t('Rider heading to shop'),
    picked: live?.phase === 'at-door' ? t('At the door') : t('On the way'), delivered: t('Delivered'), cancelled: t('Cancelled'),
  }[delivery.status];
  const tone = delivery.status === 'new' ? 'tone-accent' : delivery.status === 'delivered' ? 'tone-leaf' : delivery.status === 'cancelled' ? '' : 'tone-dark';
  return <span className={`tag ${tone}`}>{(delivery.status === 'heading' || delivery.status === 'picked') && <span className="live-dot" aria-hidden="true" />}{text}</span>;
}

export type { VehicleType };
