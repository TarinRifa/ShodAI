'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Tile } from '@/components/ui';
import { products } from '@/lib/mock-data';
import { discountedPrice, money } from '@/lib/logic';
import { useDemo } from '@/lib/store';

const condensed = products.find(p => p.id === 'condensed')!;

export default function Landing() {
  const { account } = useDemo();
  const home = account ? (account.role === 'retailer' ? '/retailer' : '/shop') : null;
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className="container">
        <nav className="site-nav" aria-label="Site">
          <Link href="/" className="brand" aria-label="Retail360 home"><span className="brand__mark">R</span>Retail360</Link>
          <div className="flex items-center gap-2">
            <a className="btn btn--quiet max-sm:hidden" href="#loop">How it works</a>
            {home ? <Link className="btn" href={home}><span className="max-sm:hidden">Open my workspace</span><span className="sm:hidden">Workspace</span></Link> : <Link className="btn" href="/signin">Sign in</Link>}
          </div>
        </nav>
      </div>
      <main id="main">
        <section className="container hero" aria-labelledby="hero-title">
          <div>
            <h1 id="hero-title">No good grocery goes to waste.</h1>
            <p className="lead">Corner shops pass near-expiry stock to neighbours, who pay less for it.</p>
            <div className="hero-actions">
              <Link className="btn btn--primary btn--lg" href="/signin#retailer">Try the shop owner demo</Link>
              <Link className="btn btn--lg" href="/signin#customer">Shop as a neighbour</Link>
            </div>
            <p className="demo-note mt-8">Static demo on sample data. Nothing is sent anywhere.</p>
          </div>
          <PriceTag />
        </section>
        <Loop />
        <Scenario />
        <Sides />
        <Stack />
      </main>
      <Footer />
    </>
  );
}

function PriceTag() {
  const [stuck, setStuck] = useState(false);
  const price = discountedPrice(120, 25);
  return (
    <figure className="price-tag m-0">
      <div className="diecut p-4">
        <div className="relative">
          <Tile product={condensed} fill="fill-lime" />
          {stuck && <span className="markdown markdown--stuck" style={{ top: 14, right: 14 }}>25%<small>off</small></span>}
        </div>
        <div className="flex items-baseline justify-between gap-3 px-1 pt-4">
          <p className="font-extrabold text-lg">Condensed milk, 397 g</p>
          <p className="num text-xl font-extrabold">
            {stuck ? <>{money(price)} <del className="muted text-base font-semibold">{money(120)}</del></> : money(120)}
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-2 px-1 pt-3 text-sm">
          <div><dt className="muted font-bold">In stock</dt><dd className="num m-0 font-extrabold">100</dd></div>
          <div><dt className="muted font-bold">Sells by 15 Dec</dt><dd className="num m-0 font-extrabold">40</dd></div>
          <div><dt className="muted font-bold">At risk</dt><dd className="num m-0 font-extrabold">60</dd></div>
        </dl>
        <hr className="rule my-4" />
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-sm" aria-live="polite">{stuck ? 'Listed for shoppers within 2 km.' : 'Expires in 10 days at Nabil Store.'}</p>
          <button type="button" className="btn btn--ink" onClick={() => setStuck(s => !s)} aria-pressed={stuck}>
            {stuck ? 'Peel it off' : 'Stick a 25% markdown'}
          </button>
        </div>
      </div>
      <figcaption className="demo-note mt-4 text-center">Sample batch from our project brief.</figcaption>
    </figure>
  );
}

const loop = [
  { word: 'Predict', module: 'StockMind', text: 'Two weeks of demand, per product.', fill: 'fill-white' },
  { word: 'Prevent', module: 'Expiry alerts', text: 'Flags units that won’t sell in time.', fill: 'fill-lime' },
  { word: 'Redistribute', module: 'FreshDeal and StockBridge', text: 'Marks them down or sends them next door.', fill: 'fill-pink' },
  { word: 'Recover', module: 'Smart basket', text: 'Neighbours buy them; sales feed the forecast.', fill: 'fill-ink' },
];

function Loop() {
  return (
    <section id="loop" className="container band" aria-labelledby="loop-title">
      <div className="section-head">
        <h2 id="loop-title">One loop, four moves.</h2>
        <p className="lead">Shop owners and shoppers, one system.</p>
      </div>
      <ol className="loop m-0 list-none p-0">
        {loop.map(s => (
          <li key={s.word} className={`diecut loop__card ${s.fill}`}>
            <h3>{s.word}</h3>
            <p className="font-extrabold">{s.module}</p>
            <p className="mt-auto">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Scenario() {
  const [discount, setDiscount] = useState(25);
  const dealPrice = discountedPrice(120, discount);
  // Brief §10: 40 regular sales at 120, 30 cans moved at 90, 30 sold at the markdown; 100 cans cost 80 each.
  const margin = 40 * 120 + 30 * 90 + 30 * dealPrice - 100 * 80;
  const saved = 30 * (120 - dealPrice);
  return (
    <section className="fill-paper band" aria-labelledby="scenario-title">
      <div className="container scenario">
        <div>
          <h2 id="scenario-title" className="h-section">Sixty cans, ten days.</h2>
          <p className="lead mt-6">100 cans cost ৳80 and sell at ৳120. Only 40 sell before they expire.</p>
          <p className="mt-4">Retail360 sends 30 to Shapla Store at ৳90 and marks the rest down.</p>
          <p className="demo-note mt-6">From our project brief. Excludes logistics and fees.</p>
        </div>
        <div className="diecut relative p-6">
          <span className="tag fill-lime absolute -top-4 right-6 rotate-3">SDG target 12.3</span>
          <label className="field" htmlFor="markdown">
            Markdown on the last 30 cans: {discount}% off, ৳{dealPrice} each
          </label>
          <input id="markdown" className="range mt-2" type="range" min={10} max={50} step={5} value={discount} onChange={e => setDiscount(Number(e.target.value))} />
          <dl className="mt-6 grid gap-6">
            <div>
              <dt className="muted text-sm font-bold">Margin on the 100 cans</dt>
              <dd className="big-figure big-figure--sm m-0" aria-live="polite">{margin < 0 ? '−' : ''}{money(Math.abs(margin))}</dd>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div><dt className="muted text-sm font-bold">Without a plan</dt><dd className="num m-0 text-3xl font-extrabold">−{money(3200)}</dd></div>
              <div><dt className="muted text-sm font-bold">Neighbours save</dt><dd className="num m-0 text-3xl font-extrabold">{money(saved)}</dd></div>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

const sides = {
  owner: [
    ['Inventory', 'Batches and expiry dates.'],
    ['StockMind', 'Forecast and reorder size.'],
    ['Retail Rescue', 'Recover at-risk stock.'],
    ['StockBridge', 'Swap surplus nearby.'],
    ['Smart Baki', 'Credit khata, Bangla reminders.'],
  ],
  shopper: [
    ['Discover', 'Search in English or Bangla.'],
    ['Compare', 'One basket, four shops.'],
    ['Rescue deals', 'Markdowns, expiry up front.'],
    ['Nearby', 'Open hours and distance.'],
    ['Authenticity', 'A label check with limits.'],
  ],
};

function Sides() {
  return (
    <section className="container band" aria-labelledby="sides-title">
      <h2 id="sides-title" className="h-section mb-12">Two doors, one shop.</h2>
      <div className="sides">
        {([['For shop owners', sides.owner], ['For shoppers', sides.shopper]] as const).map(([title, rows]) => (
          <div key={title}>
            <h3 className="section-title">{title}</h3>
            <ul>
              {rows.map(([name, text]) => <li key={name}><strong>{name}</strong><span>{text}</span></li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

const stack = [
  ['Next.js', 'This frontend, on Vercel.'],
  ['FastAPI', 'Inventory, offers, forecasts, matching.'],
  ['Supabase', 'Postgres, pgvector, auth, realtime.'],
  ['Gemini agent', 'Copilot tools with cited documents.'],
];

function Stack() {
  return (
    <section className="fill-ink band" aria-labelledby="stack-title">
      <div className="container">
        <div className="section-head">
          <h2 id="stack-title">What runs behind it.</h2>
          <p>Planned for 11 to 20 December. Today it all runs on sample data.</p>
        </div>
        <ul className="stack-row m-0 list-none p-0">
          {stack.map(([name, text]) => (
            <li key={name} className="stack-item">
              <strong className="text-lg">{name}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="container site-footer">
      <div className="footer-cols">
        <div>
          <Link href="/" className="brand" aria-label="Retail360 home"><span className="brand__mark">R</span>Retail360</Link>
          <p className="mt-4 max-w-[36ch] text-sm">Aethermind 2026, FMCG and Retail. All shops, people and prices are fictional.</p>
        </div>
        <div>
          <p className="font-bold">Demo</p>
          <ul><li><Link href="/signin#retailer">Shop owner</Link></li><li><Link href="/signin#customer">Shopper</Link></li><li><Link href="/signin">Sign in</Link></li></ul>
        </div>
        <div>
          <p className="font-bold">Project</p>
          <ul><li><a href="https://github.com/TarinRifa/Retail360">GitHub repository</a></li><li><a href="#loop">How it works</a></li></ul>
        </div>
        <div>
          <p className="font-bold">Disclosure</p>
          <p className="mt-3 text-sm">Built with AI coding tools; see the README.</p>
        </div>
      </div>
    </footer>
  );
}
