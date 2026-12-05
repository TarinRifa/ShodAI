'use client';

import { nearbyRequests, OWN_SHOP_ID, products, shops } from '@/lib/mock-data';
import { useReducedMotion } from './ui';
import { useDemo } from '@/lib/store';

// Shop positions come from the same sample coordinates as the shopper's Nearby map (0–100), squeezed to a 4:3 box.
const at = (id: string) => { const s = shops.find(x => x.id === id)!; return { ...s, cx: s.x, cy: s.y * 0.75 }; };
const own = at(OWN_SHOP_ID);
const ask = nearbyRequests[0];
const to = at(ask.shopId);
const route = `M${own.cx} ${own.cy}H60V${to.cy}H${to.cx}`;
const label = (id: string) => ({ [OWN_SHOP_ID]: { dx: 2.6, dy: 5 }, shapla: { dx: -6, dy: -4 }, karim: { dx: -8, dy: -4 }, bhaibhai: { dx: -10, dy: 6 } })[id] ?? { dx: 3, dy: 1 };

/** The neighbourhood as a night map: our shop sends the batch a nearby shop asked for; `listed` pulses the other shops, as a published markdown would reach their shoppers. */
export function NeighbourhoodMap({ listed = false, className = '' }: { listed?: boolean; className?: string }) {
  const still = useReducedMotion();
  const ownName = useDemo().shopName(OWN_SHOP_ID);
  const product = products.find(p => p.id === ask.productId)!;
  return (
    <svg className={`nmap ${className}`} viewBox="0 0 100 75" data-listed={listed} role="img" aria-label={`Map: ${ownName} sends ${ask.quantity} ${product.name.toLowerCase()} to ${to.name}, which asked for them.`}>
      <rect className="blk" x="36" y="2" width="22" height="26" rx="1.5" /><rect className="blk" x="62" y="32" width="36" height="15" rx="1.5" /><rect className="blk" x="36" y="52" width="22" height="20" rx="1.5" />
      <rect className="park" x="4" y="33" width="27" height="14" rx="2" />
      <path className="st" d="M0 30H100M0 49.5H100M34 0V75M60 0V75M0 69L100 6" />
      {shops.filter(s => s.id !== OWN_SHOP_ID).map(s => {
        const p = at(s.id);
        return <g key={s.id}><circle className="ring ring--shop" cx={p.cx} cy={p.cy} r="3" /><circle className="node" cx={p.cx} cy={p.cy} r="1.4" /><text x={p.cx + label(s.id).dx} y={p.cy + label(s.id).dy}>{s.name}</text></g>;
      })}
      <path className="trail" d={route} />
      {!still && <circle className="dot" r="1.2"><animateMotion dur="6s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.35;1" calcMode="linear" path={route} /></circle>}
      <circle className="ring" cx={own.cx} cy={own.cy} r="2.6" /><circle className="own" cx={own.cx} cy={own.cy} r="1.8" />
      <text x={own.cx + label(OWN_SHOP_ID).dx} y={own.cy + label(OWN_SHOP_ID).dy}>{ownName}</text>
    </svg>
  );
}
