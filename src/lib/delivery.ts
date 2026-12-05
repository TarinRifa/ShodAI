// Delivery arithmetic for the static demo. Riders move on the sample neighbourhood map (0–100 on both axes);
// their "live location" is worked out from when they accepted and collected the job, so every open tab agrees.
// After the backend lands, the rider app sends real GPS points and these helpers only draw them.
import { OWN_SHOP_ID, sampleAccounts, SHOPPER_HOME, shops } from './mock-data';
import type { Delivery, MapPoint, Rider, Stop, VehicleType } from './types';

/** One map unit is about 30 m on the ground. */
const KM_PER_UNIT = 0.03;
/** Demo clock: a rider covers 1 km in this many real milliseconds, so a trip plays out in a minute or two. */
const MS_PER_KM = 60_000;
/** Typical city speed, km/h, for the minutes we show. */
const speed: Record<VehicleType, number> = { Bicycle: 11, Motorbike: 20, 'Electric scooter': 16, 'Rickshaw van': 8 };

const shopPhones: Record<string, string> = { nabil: '01700-000101', shapla: '01700-000111', karim: '01700-000121', bhaibhai: '01700-000131' };

export function shopStop(shopId: string): Stop {
  const s = shops.find(x => x.id === shopId) ?? shops[0];
  const address = s.id === OWN_SHOP_ID ? sampleAccounts.retailer.shop!.address : `${s.area}, Mohammadpur, Dhaka`;
  return { name: s.name, address, phone: shopPhones[s.id], x: s.x, y: s.y };
}
export const homeStop = (name: string, address = SHOPPER_HOME.address, phone?: string, at: MapPoint = SHOPPER_HOME): Stop => ({ name, address, phone, x: at.x, y: at.y });

/** Keeps a dropped pin on land, inside the map. */
export const onLand = (p: MapPoint): MapPoint => ({ x: Math.round(Math.max(12, Math.min(97, p.x)) * 10) / 10, y: Math.round(Math.max(4, Math.min(97, p.y)) * 10) / 10 });
/** A street line for a spot on the sample map: the road it sits on and the block. */
export function streetNear(p: MapPoint) {
  const road = Math.max(1, Math.min(12, Math.round(p.y / 8)));
  const block = 'ABCDEF'[Math.min(5, Math.floor((p.x - 9) / 15.2))];
  return `Road ${road}, Block ${block}, Mohammadpur, Dhaka 1207`;
}

/** The street path between two points: along the road, then up or down the cross street. */
export const leg = (a: MapPoint, b: MapPoint): MapPoint[] => [a, { x: b.x, y: a.y }, b];
const segLen = (a: MapPoint, b: MapPoint) => Math.hypot(b.x - a.x, b.y - a.y);
const pathLen = (pts: MapPoint[]) => pts.slice(1).reduce((t, p, i) => t + segLen(pts[i], p), 0);
export const legKm = (a: MapPoint, b: MapPoint) => pathLen(leg(a, b)) * KM_PER_UNIT;

/** The point a share `k` (0–1) of the way along a path. */
export function along(pts: MapPoint[], k: number): MapPoint {
  let left = Math.max(0, Math.min(1, k)) * pathLen(pts);
  for (let i = 1; i < pts.length; i++) {
    const d = segLen(pts[i - 1], pts[i]);
    if (left <= d && d > 0) { const f = left / d; return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f }; }
    left -= d;
  }
  return pts[pts.length - 1];
}

const legMs = (a: MapPoint, b: MapPoint) => Math.max(20_000, legKm(a, b) * MS_PER_KM);

export type Phase = 'waiting' | 'to-shop' | 'at-shop' | 'to-door' | 'at-door' | 'done';
export type Live = { phase: Phase; point: MapPoint; /** progress of the current leg, 0–1 */ k: number; path: MapPoint[]; etaMin: number; km: number };

/** Where the rider is now and how long until the next stop. */
export function liveState(d: Delivery, rider: Rider | undefined, now: number): Live {
  const start = d.riderStart ?? rider?.base ?? d.from;
  const kmh = speed[rider?.vehicle ?? 'Motorbike'];
  const minutes = (a: MapPoint, b: MapPoint, k: number) => Math.max(1, Math.ceil(legKm(a, b) * (1 - k) / kmh * 60 + (k < 1 ? 1 : 0)));
  if (d.status === 'heading' && d.acceptedAt) {
    const path = leg(start, d.from);
    const k = Math.min(1, (now - d.acceptedAt) / legMs(start, d.from));
    return { phase: k < 1 ? 'to-shop' : 'at-shop', point: along(path, k), k, path, km: legKm(start, d.from), etaMin: minutes(start, d.from, k) + minutes(d.from, d.to, 0) };
  }
  if (d.status === 'picked' && d.pickedAt) {
    const path = leg(d.from, d.to);
    const k = Math.min(1, (now - d.pickedAt) / legMs(d.from, d.to));
    return { phase: k < 1 ? 'to-door' : 'at-door', point: along(path, k), k, path, km: legKm(d.from, d.to), etaMin: k < 1 ? minutes(d.from, d.to, k) : 0 };
  }
  if (d.status === 'delivered') return { phase: 'done', point: d.to, k: 1, path: leg(d.from, d.to), km: legKm(d.from, d.to), etaMin: 0 };
  const path = leg(start, d.from);
  return { phase: 'waiting', point: start, k: 0, path, km: legKm(start, d.from), etaMin: minutes(start, d.from, 0) + minutes(d.from, d.to, 0) };
}

/** Free over ৳500; otherwise ৳20 under 1 km and ৳40 beyond. */
export const deliveryFee = (subtotal: number, km: number) => subtotal >= 500 ? 0 : km < 1 ? 20 : 40;
/** What the rider earns for a job: a base, plus distance from the shop to the drop. */
export const riderPay = (d: Delivery) => 25 + Math.round(legKm(d.from, d.to) * 10) + (d.kind === 'transfer' ? 10 : 0);

export const otp = () => String(1000 + Math.floor(Math.random() * 9000));

export const isActive = (d: Delivery) => d.status === 'assigned' || d.status === 'heading' || d.status === 'picked';

/** A matched rider has this long to accept before the job goes to the next nearest. */
export const ANSWER_WITHIN_MS = 45_000;

/** Where a rider is now: the door of their last drop if they finished within half an hour, else their base. */
export function riderSpot(rider: Rider, all: Delivery[], now: number): MapPoint {
  const last = all.filter(d => d.riderId === rider.id && d.status === 'delivered' && d.deliveredAt && now - d.deliveredAt < 30 * 60_000)
    .sort((a, b) => (b.deliveredAt ?? 0) - (a.deliveredAt ?? 0))[0];
  return last ? { x: last.to.x, y: last.to.y } : rider.base;
}

/**
 * Riders who can take a job, nearest first by street distance to the pickup shop (ties go to the higher rating).
 * Only riders who are online, free, and have not already declined or missed this job count.
 */
export function rankRiders(d: Delivery, riders: Rider[], all: Delivery[], online: Record<string, boolean>, now: number) {
  const passed = [...d.declinedBy, ...(d.missedBy ?? [])];
  return riders
    .filter(r => online[r.id] && !passed.includes(r.id) && !all.some(x => x.id !== d.id && x.riderId === r.id && isActive(x)))
    .map(r => { const spot = riderSpot(r, all, now); return { rider: r, spot, km: Math.round(legKm(spot, d.from) * 100) / 100 }; })
    .sort((a, b) => a.km - b.km || b.rider.rating - a.rider.rating);
}

/** Sample jobs, timed from the moment this browser first opens the demo. */
export function seedDeliveries(now: number): Delivery[] {
  const nabil = shopStop(OWN_SHOP_ID);
  const sadia = homeStop(sampleAccounts.customer.name, SHOPPER_HOME.address, sampleAccounts.customer.phone);
  const min = 60_000;
  return [
    {
      id: 'd-2041', code: 'SD-2041', kind: 'order', shopId: OWN_SHOP_ID, from: nabil, to: sadia, customerEmail: sampleAccounts.customer.email,
      items: [{ name: 'Sweet yogurt', qty: 2 }, { name: 'Sliced bread', qty: 1 }, { name: 'Farm eggs', qty: 1 }],
      amount: 505, fee: 0, payment: 'Cash on delivery', collect: 505, coldChain: true, declinedBy: [], status: 'new', otp: '4826', createdAt: now - 4 * min,
    },
    {
      id: 'd-1180', code: 'ST-1180', kind: 'transfer', shopId: 'karim', from: shopStop('karim'), to: nabil, requestId: 'mr-1', requesterShopId: OWN_SHOP_ID,
      items: [{ name: 'Tea leaves', qty: 6 }], amount: 1290, fee: 40, payment: 'StockBridge settlement', collect: 0, declinedBy: [],
      riderId: 'sumon@shodai.local', riderStart: { x: 16, y: 20 }, status: 'picked', otp: '3071',
      createdAt: now - 25 * min, assignedAt: now - 9 * min, acceptedAt: now - 8 * min, pickedAt: now - 15_000,
    },
    {
      id: 'd-1176', code: 'ST-1176', kind: 'transfer', shopId: 'shapla', from: shopStop('shapla'), to: nabil, requestId: 'mr-2', requesterShopId: OWN_SHOP_ID,
      items: [{ name: 'Farm eggs', qty: 3 }], amount: 390, fee: 20, payment: 'StockBridge settlement', collect: 0, declinedBy: [], status: 'new', otp: '5512', createdAt: now - 12 * min,
    },
    {
      id: 'd-2033', code: 'SD-2033', kind: 'order', shopId: OWN_SHOP_ID, from: nabil, to: sadia, customerEmail: sampleAccounts.customer.email,
      items: [{ name: 'Miniket rice', qty: 1 }, { name: 'Soybean oil', qty: 1 }], amount: 664, fee: 0, payment: 'bKash', collect: 0, declinedBy: [],
      riderId: 'rafiq@shodai.local', status: 'delivered', otp: '1190', createdAt: now - 190 * min, assignedAt: now - 186 * min, acceptedAt: now - 185 * min, pickedAt: now - 176 * min, deliveredAt: now - 165 * min,
    },
    {
      id: 'd-2030', code: 'SD-2030', kind: 'order', shopId: 'shapla', from: shopStop('shapla'), to: homeStop('Nusrat Jahan', 'House 8, Road 2, Block A, Mohammadpur'),
      items: [{ name: 'UHT milk', qty: 2 }, { name: 'Sagor bananas', qty: 1 }], amount: 430, fee: 20, payment: 'Cash on delivery', collect: 450, declinedBy: [],
      riderId: 'rafiq@shodai.local', status: 'delivered', otp: '7734', createdAt: now - 260 * min, assignedAt: now - 255 * min, acceptedAt: now - 254 * min, pickedAt: now - 246 * min, deliveredAt: now - 236 * min,
    },
  ];
}

export function isDelivery(v: unknown): v is Delivery {
  if (!v || typeof v !== 'object') return false;
  const d = v as Delivery;
  return typeof d.id === 'string' && typeof d.code === 'string' && (d.kind === 'order' || d.kind === 'transfer') && typeof d.shopId === 'string'
    && !!d.from && !!d.to && Array.isArray(d.items) && Array.isArray(d.declinedBy) && ['new', 'assigned', 'heading', 'picked', 'delivered', 'cancelled'].includes(d.status);
}

/** Minutes or hours since a time, for "4 min ago". */
export function ago(then: number, now: number) {
  const m = Math.max(0, Math.round((now - then) / 60_000));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`;
}
export const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
