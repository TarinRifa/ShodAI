'use client';

import { useState } from 'react';
import { PageHead } from '@/components/ui';
import { otherDeals, shopPrices, shops } from '@/lib/mock-data';

const stocked = (shopId: string) => Object.values(shopPrices).filter(p => p[shopId] != null).length;

export default function Nearby() {
  const [sel, setSel] = useState(shops[0].id);
  const shop = shops.find(s => s.id === sel)!;
  const deals = otherDeals.filter(d => d.shopId === sel).length;

  return (
    <>
      <PageHead title="Shops near you" sub="Four neighbourhood shops within walking distance in Mohammadpur. Pick one to see its hours." />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="map diecut" role="group" aria-label="Sketch map of nearby shops">
          <svg className="map__roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 40 H100 M0 66 H100 M34 0 V100 M60 0 V100 M0 92 L100 8" />
          </svg>
          <span className="map__you" style={{ left: "54%", top: "66%" }}>You</span>
          {shops.map(s => (
            <button key={s.id} type="button" className="pin" aria-pressed={sel === s.id} style={{ left: `${s.x}%`, top: `${s.y}%` }} onClick={() => setSel(s.id)}>{s.name}</button>
          ))}
        </div>
        <section className="grid content-start gap-4" aria-live="polite">
          <h2 className="section-title">{shop.name}</h2>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
            <dt className="muted">Area</dt><dd className="m-0 font-bold">{shop.area}</dd>
            <dt className="muted">Distance</dt><dd className="m-0 font-bold">{shop.distanceKm} km</dd>
            <dt className="muted">Open</dt><dd className="m-0 font-bold">{shop.hours}</dd>
            <dt className="muted">Sample items</dt><dd className="m-0 font-bold">{stocked(shop.id)} priced</dd>
          </dl>
          {deals > 0 && <span className="tag fill-pink justify-self-start">{deals} rescue deal{deals > 1 ? 's' : ''} today</span>}
          <ul className="m-0 grid list-none gap-2 p-0">
            {shops.map(s => <li key={s.id}><button type="button" className="chip flex w-full justify-between" aria-pressed={sel === s.id} onClick={() => setSel(s.id)}><span>{s.name}</span><span className="num">{s.distanceKm} km</span></button></li>)}
          </ul>
        </section>
      </div>
      <p className="demo-note mt-6">A sketch, not to scale. Shops and locations are fictional; a real map arrives with the backend.</p>
    </>
  );
}
