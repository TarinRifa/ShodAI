'use client';

import { BrandName, LanguageSwitch, useLanguage } from '@/components/language';

import Link from 'next/link';
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone, ShoppingBasket, Youtube } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type PointerEvent } from 'react';
import { NeighbourhoodMap } from '@/components/neighbourhood-map';
import { PhotoBackdrop } from '@/components/photo-backdrop';
import { purposePhotos, shopPhotos } from '@/lib/photos';
import { CountUp, Tile, useReducedMotion } from '@/components/ui';
import { batches, ledger, planning, products, shopPrices, shops } from '@/lib/mock-data';
import { atRisk, compareBasket, discountedPrice, formatDate, money } from '@/lib/logic';
import { useDemo } from '@/lib/store';

const condensed = products.find(p => p.id === 'condensed')!;

/** True once the element has been half on screen; stays true. */
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.5 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

/** Whether the element is on screen now; flips back when it leaves, so its animation replays each visit. Undefined until first measured. */
function useInView<T extends Element>(threshold = 0.4) {
  const ref = useRef<T>(null);
  const [on, setOn] = useState<boolean>();
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on] as const;
}

/** Walks 0, 1, 2 … up to `last` while `on`, one step every `ms`; -1 when off. Jumps straight to the end under reduced motion. */
function useSteps(on: boolean | undefined, last: number, ms = 520) {
  const still = useReducedMotion();
  const [step, setStep] = useState(-1);
  useEffect(() => {
    if (!on) { setStep(-1); return; }
    if (still) { setStep(last); return; }
    let i = 0;
    setStep(0);
    const id = setInterval(() => { i += 1; setStep(i); if (i >= last) clearInterval(id); }, ms);
    return () => clearInterval(id);
  }, [on, last, ms, still]);
  return step;
}

/** Sets --mx/--my on the card under the mouse, for the soft spotlight that follows the cursor. */
function spotlight(e: PointerEvent<HTMLElement>, selector: string) {
  const card = e.pointerType === 'mouse' ? (e.target as HTMLElement).closest<HTMLElement>(selector) : null;
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${e.clientX - r.left}px`);
  card.style.setProperty('--my', `${e.clientY - r.top}px`);
}

/** A heading whose words rise in one after another as it scrolls into view. */
function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="word" style={{ '--i': i } as React.CSSProperties}>{w}</span></Fragment>)}</>;
}

export default function Landing() {
  const { t } = useLanguage();
  const { account } = useDemo();
  const home = account ? (account.role === 'retailer' ? '/retailer' : account.role === 'rider' ? '/rider' : '/shop') : null;
  return (
    <>
      <a className="skip" href="#main">{t("Skip to content")}</a>
      <div className="on-night landing-top">
        <PhotoBackdrop captions />
        <div className="container">
          <nav className="site-nav" aria-label="Site">
            <Link href="/" className="brand" aria-label="ShodAI home"><span className="brand__mark" aria-hidden="true" /><BrandName /></Link>
            <div className="site-nav__links">
              <a href="#loop">{t("How it works")}</a>
              <a href="#scenario">{t("The numbers")}</a>
              <a href="#sides">{t("Shops and shoppers")}</a>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitch />
              {home ? <Link className="btn btn--primary" href={home}>{t("Open my workspace")}</Link> : <>
                <Link className="btn btn--night max-sm:hidden" href="/signin">{t("Sign in")}</Link>
                <Link className="btn btn--primary" href="/signin#create">{t("Get started")}</Link>
              </>}
            </div>
          </nav>
        </div>
        <main id="main">
          <section className="container hero" aria-labelledby="hero-title">
            <div>
              <h1 id="hero-title" className="hero-title"><span>{t("No good grocery")}</span> <span>{t("goes to waste.")}</span></h1>
              <p className="lead">{t("Corner shops pass near-expiry stock to neighbours, who pay less for it.")}</p>
              <div className="hero-actions">
                <Link className="btn btn--primary btn--lg" href="/signin#create-retailer">{t("Start as a shop owner")}</Link>
                <Link className="btn btn--night btn--lg" href="/signin#create-customer">{t("Shop as a neighbour")}</Link>
              </div>
              <p className="hero-note">{t("Already on ShodAI?")} <Link href="/signin">{t("Sign in")}</Link></p>
            </div>
            <HeroScene />
          </section>
        </main>
      </div>
      <Loop />
      <Scenario />
      <Sides />
      <Purpose />
      <Footer />
    </>
  );
}

/** The neighbourhood map on a tilted plane, two shelf tags and the batch card lifted off it. Follows the mouse a little. */
function HeroScene() {
  const { t } = useLanguage();
  const [stuck, setStuck] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const price = discountedPrice(120, 25);

  function tilt(e: PointerEvent<HTMLDivElement>) {
    if (still || e.pointerType !== 'mouse' || !stage.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    stage.current.style.setProperty('--ry', `${-10 + x * 8}deg`);
    stage.current.style.setProperty('--rx', `${14 - y * 8}deg`);
  }
  function reset() { stage.current?.style.removeProperty('--ry'); stage.current?.style.removeProperty('--rx'); }

  return (
    <div className="scene" onPointerMove={tilt} onPointerLeave={reset}>
      <div className="scene__depth">
      <div className="scene__stage" ref={stage}>
        <div className="scene__plane"><NeighbourhoodMap listed={stuck} /></div>
        {/* Two more batches at risk, in colour. */}
        <div className="scene__float scene__tag scene__tag--a" style={{ top: '-12%', left: '34%', '--z': '50px', '--rz': '-3deg', '--tag-c': '#D8432C' } as React.CSSProperties} aria-hidden="true">
          <span className="scene__tag-photo"><img src="/photos/products/tomato.webp" alt="" /></span>
          <span className="scene__tag-text"><b lang="bn">টমেটো</b><span>{t("Tomatoes, 6 kg at risk")}</span><span className="tag tone-accent">{t("3 days left")}</span></span>
        </div>
        <div className="scene__float scene__tag scene__tag--b" style={{ top: '40%', right: '-9%', '--z': '70px', '--rz': '3deg', '--tag-c': '#3E8E3A', animationDelay: '-3s' } as React.CSSProperties} aria-hidden="true">
          <span className="scene__tag-photo"><img src="/photos/products/chili.webp" alt="" /></span>
          <span className="scene__tag-text"><b lang="bn">কাঁচা মরিচ</b><span>{t("Green chillies, 2 packs at risk")}</span><span className="tag tone-accent">{t("2 days left")}</span></span>
        </div>
        <figure className="scene__float scene__card m-0">
          <div className="card relative grid gap-3">
            <div className="flex items-center gap-3">
              <div className="w-24 shrink-0"><Tile product={condensed} fill="tone-paper" /></div>
              <div className="min-w-0">
                <p className="font-semibold leading-tight">{t("Condensed milk, 397 g")}</p>
                <p className="num mt-1 text-lg font-semibold">{stuck ? <>{money(price)} <del className="muted text-sm font-medium">{money(120)}</del></> : money(120)}</p>
              </div>
            </div>
            <p className="muted text-sm" aria-live="polite">{stuck ? 'Listed for shoppers within 2 km.' : '60 of 100 cans won’t sell by 15 Dec.'}</p>
            <button type="button" className="btn btn--dark w-full" onClick={() => setStuck(s => !s)} aria-pressed={stuck}>{stuck ? 'Peel it off' : 'Stick a 25% markdown'}</button>
            {stuck && <span className="markdown markdown--stuck" style={{ top: -30, right: -24 }}>25%<small>{t("off")}</small></span>}
          </div>
          <figcaption className="visually-hidden">{t("A batch at Nabil Store, Mohammadpur.")}</figcaption>
        </figure>
        {/* The shopper's side of the same moment: a markdown at the shop becomes a deal on a neighbour's phone. */}
        <div className="scene__float scene__shopper" data-deal={stuck} aria-live="polite">
          <span className="scene__shopper-head"><ShoppingBasket size={13} aria-hidden="true" />{t("For shoppers nearby")}</span>
          {stuck ? (
            <>
              <b className="scene__shopper-bn" lang="bn">সাশ্রয়</b>
              <span>{t("New deal, 300 m away")} · <span className="num">{money(price)}</span> <del className="num">{money(120)}</del></span>
              <span className="tag tone-leaf">{t("You save")} <span className="num">{money(120 - price)}</span></span>
            </>
          ) : (
            <>
              <b className="scene__shopper-bn" lang="bn">বাজার</b>
              <span>{t("Your basket, cheapest nearby")}</span>
              <span className="tag tone-leaf">{t("Delivered to your door")}</span>
            </>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}

const loop = [
  { word: 'Predict', module: 'StockMind', text: 'Two weeks of demand, per product.', tone: 'tone-white', who: 'For shops' },
  { word: 'Prevent', module: 'Expiry alerts', text: 'Flags units that won’t sell in time.', tone: 'tone-leaf', who: 'For shops' },
  { word: 'Redistribute', module: 'FreshDeal and StockBridge', text: 'Marks them down or sends them next door.', tone: 'tone-accent', who: 'Shops to shoppers' },
  { word: 'Recover', module: 'Smart basket', text: 'Neighbours pay less and get it delivered; every sale feeds the forecast.', tone: 'tone-dark', who: 'For shoppers' },
];

function Loop() {
  const { t } = useLanguage();
  return (
    <section id="loop" className="container band" aria-labelledby="loop-title">
      <div className="section-head reveal">
        <h2 id="loop-title" className="words"><Words text={t("One loop, four moves.")} /></h2>
        <p className="lead">{t("Shop owners and shoppers, one system.")}</p>
      </div>
      <ol className="loop m-0 list-none p-0" onPointerMove={e => spotlight(e, '.loop__card')}>
        {loop.map((s, i) => (
          <li key={s.word} className={`loop__card ${s.tone}`}>
            <span className="shutter" aria-hidden="true">
              <span className="shutter__sign"><b>0{i + 1}</b><span>{t(s.word)}</span></span>
            </span>
            <span className="shutter-frame" aria-hidden="true" />
            <span className="loop__n" aria-hidden="true">0{i + 1}</span>
            <span className="loop__who">{t(s.who)}</span>
            <h3>{t(s.word)}</h3>
            <p className="mod">{t(s.module)}</p>
            <p>{t(s.text)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Scenario() {
  const { t } = useLanguage();
  const [discount, setDiscount] = useState(25);
  const dealPrice = discountedPrice(120, discount);
  // Brief §10: 40 regular sales at 120, 30 cans moved at 90, 30 sold at the markdown; 100 cans cost 80 each.
  const margin = 40 * 120 + 30 * 90 + 30 * dealPrice - 100 * 80;
  const saved = 30 * (120 - dealPrice);
  const [card, seen] = useSeen<HTMLDivElement>();
  return (
    <section id="scenario" className="band band--paper" aria-labelledby="scenario-title">
      <div className="container scenario">
        <div className="reveal">
          <h2 id="scenario-title" className="h-section words"><Words text={t("Sixty cans, ten days.")} /></h2>
          <p className="lead mt-6">{t("100 cans cost ৳80 and sell at ৳120. Only 40 sell before they expire.")}</p>
          <p className="mt-4 text-[var(--color-ink-2)]">{t("ShodAI sends 30 to Shapla Store at ৳90 and marks the rest down.")}</p>
          <p className="note mt-6">{t("Excludes logistics and fees.")}</p>
        </div>
        <div ref={card} className="card scroll-pop grid gap-6 p-8 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="field" htmlFor="markdown">{t("Markdown on the last 30 cans")}</label>
            <span className="tag tone-leaf">SDG target 12.3</span>
          </div>
          <div>
            <input id="markdown" className="range" type="range" min={10} max={50} step={5} value={discount} onChange={e => setDiscount(Number(e.target.value))} aria-valuetext={`${discount}% off, ৳${dealPrice} each`} />
            <p className="num muted text-sm">{discount}% off, ৳{dealPrice} each</p>
          </div>
          <dl className="m-0 grid gap-6">
            <div>
              <dt className="muted text-sm">{t("Margin on the 100 cans")}</dt>
              <dd className="big-figure big-figure--sm m-0"><span aria-hidden="true"><CountUp value={seen ? margin : -3200} format={n => (n < 0 ? '−' : '') + money(Math.abs(n))} /></span><span className="visually-hidden" aria-live="polite">{margin < 0 ? '−' : ''}{money(Math.abs(margin))}</span></dd>
            </div>
            <div className="grid grid-cols-2 gap-6 border-t border-rule pt-5">
              <div><dt className="muted text-sm">{t("Without a plan")}</dt><dd className="num m-0 text-2xl font-semibold text-[var(--color-error)]">−{money(3200)}</dd></div>
              <div><dt className="muted text-sm">{t("Neighbours save")}</dt><dd className="num m-0 text-2xl font-semibold text-[var(--color-leaf-deep)]">{money(saved)}</dd></div>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

// Both cards are worked from the sample shop's own data, so they match what the app shows after sign-in.
const oilPlan = planning.find(p => p.productId === 'oil')!;
const oilLeft = batches.filter(b => b.productId === 'oil').reduce((t, b) => t + b.qty, 0);
const oilNeeded = oilPlan.forecast.slice(0, oilPlan.leadTimeDays).reduce((t, n) => t + n, 0) + oilPlan.safetyStock;
const milkBatch = batches.find(b => b.id === 'b-milk-1')!;
const overdue = ledger.find(a => a.id === 'l-3')!;
const morning = [
  { what: `Soybean oil: ${oilLeft} left, ${oilNeeded} needed before the next delivery`, act: 'Reorder' },
  { what: `UHT milk: ${atRisk(milkBatch)} packs won’t sell by ${formatDate(milkBatch.expiresOn)}`, act: 'Mark down' },
  { what: `${overdue.name} owes ${money(overdue.balance)}, due ${formatDate(overdue.due)}`, act: 'Remind' },
];
const basket = { rice: 1, eggs: 1, onion: 1, milk: 2 };
const quotes = compareBasket(basket, shopPrices, shops.map(s => s.id)).quotes.sort((a, b) => b.total - a.total);
const cheapest = quotes[quotes.length - 1];

function Sides() {
  const { t } = useLanguage();
  const [prices, pricesOn] = useInView<HTMLUListElement>();
  const [rows, rowsOn] = useInView<HTMLUListElement>();
  const best = quotes.indexOf(cheapest);
  const step = useSteps(pricesOn, best);
  return (
    <section id="sides" className="container band" aria-labelledby="sides-title">
      <h2 id="sides-title" className="h-section words mb-12"><Words text={t("Two doors, one shop.")} /></h2>
      <div className="sides" onPointerMove={e => spotlight(e, '.side-card')}>
        <div className="side-card on-night scroll-pop">
          <h3>{t("For shop owners")}</h3>
          <p className="side-card__lead">{shops[0].name}, this morning.</p>
          <ul ref={rows} className="side-card__rows" data-on={rowsOn === undefined ? undefined : String(rowsOn)}>{morning.map(m => <li key={m.act}><span>{m.what}</span><b className="side-card__act">{m.act}</b></li>)}</ul>
          <Link className="btn btn--primary btn--lg" href="/signin#create-retailer">{t("Open a shop account")}</Link>
        </div>
        <div className="side-card side-card--leaf scroll-pop">
          <h3>{t("For shoppers")}</h3>
          <p className="side-card__lead">Rice, eggs, onions and 2 milk, at four shops nearby.</p>
          <ul ref={prices} className="side-card__prices" data-on={step >= 0 || undefined} style={{ '--step': Math.max(step, 0), '--rows': quotes.length } as React.CSSProperties}>{quotes.map((q, i) => (
            <li key={q.shopId} data-at={i === step || undefined} data-landed={(i === best && step === best) || undefined}>
              <span>{shops.find(s => s.id === q.shopId)!.name}{q === cheapest && ', cheapest'}</span>
              <b><CountUp value={pricesOn ? q.total : 0} format={money} /></b>
            </li>
          ))}</ul>
          <Link className="btn btn--night btn--lg" href="/signin#create-customer">{t("Start shopping")}</Link>
        </div>
      </div>
    </section>
  );
}

const benefits = [
  ['Catch waste early', 'Spot slow-moving batches while there is still time to sell them.'],
  ['Protect shop earnings', 'Recover value through a markdown, a nearby transfer, or an eligible return.'],
  ['Help neighbours save', 'Shoppers find nearby deals with the price and expiry date up front, compare their basket across shops and get it delivered.'],
];

function Purpose() {
  const { t } = useLanguage();
  return (
    <section className="band band--paper" aria-labelledby="purpose-title">
      <div className="container">
        <div className="section-head section-head--stack reveal">
          <h2 id="purpose-title" className="words"><Words text={t("Why we built ShodAI.")} /></h2>
          <p className="mission">{t("Good food should reach a neighbour before it goes to waste.")}</p>
        </div>
        <ul className="stack-row m-0 list-none p-0">
          {benefits.map(([name, text], i) => {
            const photo = purposePhotos[i];
            return (
              <li key={name} className="scroll-pop" style={{ '--i': i } as React.CSSProperties}>
                <article className="purpose-card">
                  <figure className="purpose-card__media">
                    <img src={photo.src} alt={photo.place} loading="lazy" style={photo.position ? { objectPosition: photo.position } : undefined} />
                    <span className="purpose-card__num" aria-hidden="true">0{i + 1}</span>
                    {i === 2 && <span className="purpose-card__badge"><ShoppingBasket size={13} aria-hidden="true" />{t("For shoppers")}</span>}
                  </figure>
                  <div className="purpose-card__body">
                    <strong>{t(name)}</strong>
                    <span>{t(text)}</span>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const footerSocial = [
  { label: 'Facebook', Icon: Facebook },
  { label: 'Instagram', Icon: Instagram },
  { label: 'LinkedIn', Icon: Linkedin },
  { label: 'YouTube', Icon: Youtube },
];

function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="container site-footer">
      <div className="footer-cols">
        <div>
          <Link href="/" className="brand" aria-label="ShodAI home"><span className="brand__mark" aria-hidden="true" /><BrandName /></Link>
          <p className="muted mt-4 max-w-[36ch]">Rescue near-expiry groceries in your neighbourhood. Corner shops sell more, neighbours pay less, less food goes to waste.</p>
          {/* PLACEHOLDER: point these at the real ShodAI social pages. */}
          <ul className="footer-social" aria-label="ShodAI on social media">
            {footerSocial.map(({ label, Icon }) => (
              <li key={label}><a href="#" aria-label={label}><Icon size={18} aria-hidden="true" /></a></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold">Product</p>
          <ul>
            <li><a href="#loop">{t("How it works")}</a></li>
            <li><a href="#scenario">{t("The numbers")}</a></li>
            <li><a href="#sides">{t("Shops and shoppers")}</a></li>
            <li><Link href="/signin#create-retailer">For shop owners</Link></li>
            <li><Link href="/signin#create-customer">For shoppers</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Company</p>
          <ul>
            <li><a href="#purpose-title">About us</a></li>
            <li><a href="#">Careers</a></li>
            <li><a href="#">Press</a></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Support</p>
          <ul>
            <li><a href="#">Help centre</a></li>
            <li><Link href="/signin">{t("Sign in")}</Link></li>
            <li><a href="#">Privacy policy</a></li>
            <li><a href="#">Terms of service</a></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Contact</p>
          <ul className="footer-contact">
            <li><Mail size={16} aria-hidden="true" /><a href="mailto:shodai.team@gmail.com">shodai.team@gmail.com</a></li>
            <li><Phone size={16} aria-hidden="true" /><a href="tel:+8801991000166">+880 1991-000166</a></li>
            <li><MapPin size={16} aria-hidden="true" /><span>House 14, Road 6, Block C, Niketon, Gulshan 1, Dhaka 1212, Bangladesh</span></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <p>© 2026 ShodAI. All rights reserved.</p>
        {/* The CC BY and CC BY-SA photo licences require this credit; it stays one click away. */}
        <details className="footer-credits">
          <summary>Photo credits</summary>
          <p className="note mt-2">Photographs from Wikimedia Commons: {[...shopPhotos, ...purposePhotos].map((p, i) => <span key={p.src}>{i > 0 && ', '}<a className="underline" href={p.page}>{p.author}</a> (<a className="underline" href={p.licenceUrl}>{p.licence}</a>)</span>)}. Resized, some cropped, for the web.</p>
        </details>
      </div>
    </footer>
  );
}
