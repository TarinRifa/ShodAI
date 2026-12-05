'use client';

import { BrandName, LanguageSwitch, useLanguage } from '@/components/language';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Banknote, Bike, BookOpen, Lock, Snowflake, ChartColumn, CircleHelp, Gauge, HandCoins, LogOut, Menu, Minus, Package, Plus, ShieldCheck, ShoppingBasket, Sparkles, Store, Tag, Trash2, Truck, LifeBuoy, Search, MapPin, Scale } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Copilot } from './copilot';
import { Dialog, initials, Tile, Toast } from './ui';
import { atRisk, money } from '@/lib/logic';
import { deliveryFee, homeStop, legKm, otp, shopStop, streetNear } from '@/lib/delivery';
import { AddressPicker } from './delivery';
import { BkashMark, MastercardMark, NagadMark, VisaMark } from './pay-logos';
import type { MapPoint } from '@/lib/types';
import { OWN_SHOP_ID, SHOPPER_HOME, shopPrices } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Role } from '@/lib/types';

/** Sends visitors without the right demo session to sign-in; renders nothing until the session is read. */
function useGate(role: Role) {
  const { ready, account } = useDemo();
  const router = useRouter();
  const ok = ready && account?.role === role;
  useEffect(() => {
    if (!ready) return;
    if (!account) router.replace('/signin');
    else if (account.role !== role) router.replace(account.role === 'retailer' ? '/retailer' : account.role === 'rider' ? '/rider' : '/shop');
  }, [ready, account, role, router]);
  return ok;
}

type NavItem = { href: string; label: string; icon: LucideIcon; group: string };
const retailerNav: NavItem[] = [
  { href: '/retailer', label: 'Today', icon: Gauge, group: 'Shop' },
  { href: '/retailer/inventory', label: 'Inventory', icon: Package, group: 'Shop' },
  { href: '/retailer/orders', label: 'Orders', icon: Bike, group: 'Shop' },
  { href: '/retailer/sales', label: 'Sales', icon: ChartColumn, group: 'Shop' },
  { href: '/retailer/stockmind', label: 'StockMind', icon: Sparkles, group: 'Rescue engine' },
  { href: '/retailer/rescue', label: 'Retail Rescue', icon: LifeBuoy, group: 'Rescue engine' },
  { href: '/retailer/freshdeal', label: 'FreshDeal', icon: Tag, group: 'Rescue engine' },
  { href: '/retailer/stockbridge', label: 'StockBridge', icon: Truck, group: 'Rescue engine' },
  { href: '/retailer/baki', label: 'Smart Baki', icon: HandCoins, group: 'Business' },
  { href: '/retailer/knowledge', label: 'Knowledge hub', icon: BookOpen, group: 'Business' },
];

function HelpDialog({ open, onClose, role }: { open: boolean; onClose: () => void; role: Role }) {
  const { t } = useLanguage();
  return (
    <Dialog open={open} onClose={onClose} title={t("How to explore")}>
      {role === 'retailer' ? (
        <ol className="m-0 grid gap-3 pl-5">
          <li>{t("Open")} <strong>{t("Retail Rescue")}</strong>, pick a batch and approve its plan.</li>
          <li>Publish a <strong>FreshDeal</strong>. Sign out, sign in as the shopper, and find it under Rescue deals.</li>
          <li>Record a sale in <strong>{t("Inventory")}</strong> and watch the earliest-expiring batch go down first.</li>
          <li>Ask ShodAI 360 in English or বাংলা.</li>
        </ol>
      ) : (
        <ol className="m-0 grid gap-3 pl-5">
          <li>Add groceries from <strong>{t("Discover")}</strong>, then open <strong>{t("Compare")}</strong>.</li>
          <li>Set a budget and see each shop’s total and the cheapest split.</li>
          <li>Grab a <strong>Rescue deal</strong>; expiry dates are always shown.</li>
        </ol>
      )}
    </Dialog>
  );
}

export function RetailerShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const ok = useGate('retailer');
  const { account, signOut, batches, deliveries } = useDemo();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => setOpen(false), [path]);
  if (!ok || !account) return null;
  const riskCount = batches.filter(b => atRisk(b) > 0).length;
  const newOrders = deliveries.filter(d => d.shopId === OWN_SHOP_ID && d.status === 'new').length;

  return (
    <div className="shell">
      <a className="skip" href="#main">{t("Skip to content")}</a>
      <aside className="sidebar" data-open={open} aria-label="Workspace">
        <Link href="/retailer" className="brand mb-2 px-2" aria-label="ShodAI workspace home"><span className="brand__mark" aria-hidden="true" /><BrandName /></Link>
        <nav className="grid gap-1" aria-label="Workspace sections">
          {retailerNav.map((n, i) => (
            <div key={n.href} className="contents">
              {(i === 0 || retailerNav[i - 1].group !== n.group) && <p className="side-group">{t(n.group)}</p>}
              <Link className="side-link" href={n.href} aria-current={path === n.href ? 'page' : undefined}>
                <n.icon size={18} aria-hidden="true" /> {t(n.label)}
                {n.href === '/retailer/rescue' && riskCount > 0 && <span className="count" aria-label={`${riskCount} batches at risk`}>{riskCount}</span>}
                {n.href === '/retailer/orders' && newOrders > 0 && <span className="count" aria-label={`${newOrders} orders need a rider`}>{newOrders}</span>}
              </Link>
            </div>
          ))}
        </nav>
        <div className="mt-auto grid gap-1">
          <button type="button" className="side-link w-full border-0 bg-transparent text-left" onClick={() => setHelp(true)}><CircleHelp size={18} aria-hidden="true" /> {t("How to explore")}</button>
          <button type="button" className="side-link w-full border-0 bg-transparent text-left" onClick={signOut}><LogOut size={18} aria-hidden="true" /> {t("Sign out")}</button>
          <Link className="side-me" href="/retailer/profile" aria-current={path === '/retailer/profile' ? 'page' : undefined}>
            <span className="avatar" aria-hidden="true">{initials(account.name)}</span>
            <span className="min-w-0 text-sm font-medium">{account.name}<small className="truncate">{account.shop ? `${account.shop.name}, ${account.shop.area}` : t('Profile')}</small></span>
          </Link>
        </div>
      </aside>
      {open && <button type="button" className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="workspace">
        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={22} /></button>
          <p className="topbar__shop"><Store size={16} aria-hidden="true" />{account.shop?.name ?? 'Your shop'}</p>
          <span className="spacer" />
          <LanguageSwitch />
          <span className="topbar__date max-sm:hidden">{t("Saturday, 5 December 2026")}</span>
        </header>
        <main id="main" className="page" key={path}>{children}</main>
      </div>
      <HelpDialog open={help} onClose={() => setHelp(false)} role="retailer" />
      <Copilot />
      <Toast />
    </div>
  );
}

export function RiderShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const ok = useGate('rider');
  const { account, signOut, riderId, riderState } = useDemo();
  const path = usePathname();
  if (!ok || !account || !riderId) return null;
  const state = riderState(riderId);
  return (
    <div className="shell">
      <a className="skip" href="#main">{t("Skip to content")}</a>
      <header className="topbar py-2">
        <Link href="/rider" className="brand mr-2" aria-label="ShodAI rider home"><span className="brand__mark" aria-hidden="true" /><BrandName className="max-sm:hidden" /></Link>
        <span className="tag tone-dark max-sm:hidden"><Bike size={13} aria-hidden="true" />{t("Rider")}</span>
        <span className="spacer" />
        <span className="rider-state" data-state={state}>{t({ available: 'Online', requested: 'New request', busy: 'On a delivery', offline: 'Offline' }[state])}</span>
        <LanguageSwitch />
        <span className="avatar" aria-label={account.name} title={account.name}>{initials(account.name)}</span>
        <button type="button" className="icon-btn" aria-label={`Sign out ${account.name}`} onClick={signOut}><LogOut size={20} /></button>
      </header>
      <main id="main" className="page" key={path}>{children}</main>
      <Toast />
    </div>
  );
}

const shopNav = [
  { href: '/shop', label: 'Discover', icon: Search },
  { href: '/shop/compare', label: 'Compare', icon: Scale },
  { href: '/shop/deals', label: 'Rescue deals', icon: Tag },
  { href: '/shop/nearby', label: 'Nearby', icon: MapPin },
  { href: '/shop/orders', label: 'My orders', icon: Bike },
  { href: '/shop/authenticity', label: 'Authenticity', icon: ShieldCheck },
];

export function ShopShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const ok = useGate('customer');
  const { account, signOut, cart, dealLines, deliveries } = useDemo();
  const path = usePathname();
  const [basket, setBasket] = useState(false);
  const [help, setHelp] = useState(false);
  if (!ok || !account) return null;
  const count = Object.values(cart).reduce((a, b) => a + b, 0) + dealLines.reduce((a, l) => a + l.qty, 0);
  const riding = deliveries.some(d => d.customerEmail === (account.from ?? account.email) && (d.status === 'heading' || d.status === 'picked'));

  return (
    <div className="shell">
      <a className="skip" href="#main">{t("Skip to content")}</a>
      <header className="topbar flex-wrap gap-y-0 py-2">
        <Link href="/shop" className="brand mr-4" aria-label="ShodAI shop home"><span className="brand__mark" aria-hidden="true" /><BrandName className="max-sm:hidden" /></Link>
        <nav className="tabs order-3 w-full md:order-none md:w-auto" aria-label="Shop sections">
          {shopNav.map(n => <Link key={n.href} className="tab" href={n.href} aria-current={path === n.href ? 'page' : undefined}><n.icon size={16} aria-hidden="true" />{t(n.label)}{n.href === '/shop/orders' && riding && <span className="live-dot" aria-label={t('Rider on the way')} />}</Link>)}
        </nav>
        <span className="spacer" />
          <LanguageSwitch />
        <button type="button" className="icon-btn" aria-label={t("How to explore")} onClick={() => setHelp(true)}><CircleHelp size={20} /></button>
        <button type="button" className="btn btn--dark" onClick={() => setBasket(true)} aria-label={`Basket, ${count} items`}><ShoppingBasket size={18} aria-hidden="true" /> <span key={count} className="num bump">{count}</span></button>
        <Link className="icon-btn" href="/shop/profile" aria-label={`Profile, ${account.name}`} aria-current={path === '/shop/profile' ? 'page' : undefined}><span className="avatar" aria-hidden="true">{initials(account.name)}</span></Link>
        <button type="button" className="icon-btn" aria-label={`Sign out ${account.name}`} onClick={signOut}><LogOut size={20} /></button>
      </header>
      <main id="main" className="page" key={path}>{children}</main>
      <BasketDialog open={basket} onClose={() => setBasket(false)} />
      <HelpDialog open={help} onClose={() => setHelp(false)} role="customer" />
      <Copilot />
      <Toast />
    </div>
  );
}

function BasketDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const { account, products, cart, setQty, dealLines, removeDeal, notify, placeOrder, shops } = useDemo();
  const router = useRouter();
  const [step, setStep] = useState<'basket' | 'checkout'>('basket');
  const [pickup, setPickup] = useState('nabil');
  const [how, setHow] = useState<'delivery' | 'pickup'>('delivery');
  const [pay, setPay] = useState('Cash on delivery');
  const [house, setHouse] = useState('Flat 4B, House 21');
  const [spot, setSpot] = useState<MapPoint>(SHOPPER_HOME);
  const [note, setNote] = useState('');
  const lines = products.filter(p => cart[p.id]);
  const price = (pid: string) => shopPrices[pid]?.[pickup] ?? null;
  const itemsTotal = lines.reduce((t, p) => t + (price(p.id) ?? 0) * cart[p.id], 0);
  const missing = lines.filter(p => price(p.id) == null);
  const dealsTotal = dealLines.reduce((t, l) => t + l.price * l.qty, 0);
  const empty = lines.length === 0 && dealLines.length === 0;
  const close = () => { setStep('basket'); onClose(); };
  const shopName = shops.find(s => s.id === pickup)?.name;
  const km = legKm(shopStop(pickup), spot);
  // Only groceries from this shop ride with the rider; rescue deals are collected at their own shops.
  const canDeliver = lines.some(p => price(p.id) != null);
  const delivering = how === 'delivery' && canDeliver;
  const fee = delivering ? deliveryFee(itemsTotal, km) : 0;
  const chilled = lines.some(p => ['Dairy & eggs', 'Meat & fish', 'Frozen'].includes(p.category));
  const cash = delivering ? 'Cash on delivery' : 'Cash on pickup';
  const payOptions = [cash, 'bKash', 'Nagad', 'Card'];
  const payPicked = pay.startsWith('Cash') ? cash : pay;

  function place() {
    const stocked = lines.filter(p => price(p.id) != null);
    if (delivering && stocked.length > 0 && account) {
      if (!house.trim()) { notify('Add your flat or house number so the rider finds the door.'); return; }
      placeOrder({
        shopId: pickup, from: shopStop(pickup), to: homeStop(account.name, `${house.trim()}, ${streetNear(spot)}${note.trim() ? ` (${note.trim()})` : ''}`, account.phone, spot),
        customerEmail: account.from ?? account.email, items: stocked.map(p => ({ name: p.name, qty: cart[p.id] })),
        amount: itemsTotal, fee, payment: payPicked, collect: payPicked.startsWith('Cash') ? itemsTotal + fee : 0, coldChain: chilled, otp: otp(),
      });
    }
    for (const p of lines) setQty(p.id, 0);
    for (const l of dealLines) removeDeal(l.dealId);
    close();
    if (delivering) { notify(`Order sent to ${shopName}. ShodAI is finding the nearest rider now.`); router.push('/shop/orders'); }
    else notify('Reserved for pickup. The shop has your order.');
  }

  return (
    <Dialog open={open} onClose={close} title={step === 'basket' ? 'Your basket' : 'Checkout preview'}>
      {empty ? (
        <div className="grid justify-items-start gap-3">
          <p>Nothing here yet. Add groceries from Discover or grab a rescue deal.</p>
          <button type="button" className="btn btn--dark" onClick={() => { close(); router.push('/shop'); }}>{t("Go to Discover")}</button>
        </div>
      ) : step === 'basket' ? (
        <>
          <label className="field">Price it at
            <select className="input" value={pickup} onChange={e => setPickup(e.target.value)}>
              {shops.map(s => <option key={s.id} value={s.id}>{s.name}, {s.distanceKm} {t("km")}</option>)}
            </select>
          </label>
          <ul className="m-0 grid list-none gap-3 p-0">
            {lines.map(p => (
              <li key={p.id} className="flex items-center gap-3">
                <Tile product={p} small />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t(p.name)}, {p.pack}</p>
                  <p className="muted text-sm">{price(p.id) == null ? 'Not stocked here' : `${money(price(p.id)!)} each`}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" className="icon-btn" aria-label={`One less ${p.name}`} onClick={() => setQty(p.id, cart[p.id] - 1)}>{cart[p.id] === 1 ? <Trash2 size={16} /> : <Minus size={16} />}</button>
                  <span className="num w-6 text-center font-semibold">{cart[p.id]}</span>
                  <button type="button" className="icon-btn" aria-label={`One more ${p.name}`} onClick={() => setQty(p.id, cart[p.id] + 1)}><Plus size={16} /></button>
                </div>
              </li>
            ))}
            {dealLines.map(l => {
              const p = products.find(x => x.id === l.productId)!;
              return (
                <li key={l.dealId} className="flex items-center gap-3">
                  <Tile product={p} small fill="tone-accent" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{t(p.name)}, rescue deal</p>
                    <p className="muted text-sm">{l.qty} × {money(l.price)} from {shops.find(s => s.id === l.shopId)?.name}</p>
                  </div>
                  <button type="button" className="icon-btn" aria-label={`Remove ${p.name} deal`} onClick={() => removeDeal(l.dealId)}><Trash2 size={16} /></button>
                </li>
              );
            })}
          </ul>
          <hr className="rule" />
          <dl className="grid gap-1 text-sm">
            <div className="flex justify-between"><dt>Groceries at {shops.find(s => s.id === pickup)?.name}</dt><dd className="num m-0 font-semibold">{money(itemsTotal)}</dd></div>
            {dealLines.length > 0 && <div className="flex justify-between"><dt>{t("Rescue deals")}</dt><dd className="num m-0 font-semibold">{money(dealsTotal)}</dd></div>}
            <div className="flex justify-between text-lg"><dt className="font-semibold">{t("Total")}</dt><dd className="num m-0 font-semibold">{money(itemsTotal + dealsTotal)}</dd></div>
          </dl>
          {missing.length > 0 && <p className="text-sm">{missing.map(p => p.name).join(', ')} not stocked at this shop. Compare finds a split that covers everything.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn--primary" onClick={() => setStep('checkout')}>{t("Checkout preview")}</button>
            <button type="button" className="btn" onClick={() => { close(); router.push('/shop/compare'); }}>{t("Compare shops")}</button>
          </div>
        </>
      ) : (
        <>
          <div className="fulfil" role="radiogroup" aria-label={t('How do you want it?')}>
            <button type="button" role="radio" aria-checked={delivering} disabled={!canDeliver} onClick={() => setHow('delivery')}>
              <Bike size={22} aria-hidden="true" /><b>{t('Home delivery')}</b><small>{!canDeliver ? t('Add groceries from this shop to get them delivered') : deliveryFee(itemsTotal, km) === 0 ? t('Free over ৳500') : `${money(deliveryFee(itemsTotal, km))} · ${km.toFixed(1)} ${t('km')}`}</small>
            </button>
            <button type="button" role="radio" aria-checked={!delivering} onClick={() => setHow('pickup')}>
              <Store size={22} aria-hidden="true" /><b>{t('Pick up myself')}</b><small>{t('Free')} · {shopName}</small>
            </button>
          </div>
          {delivering && <>
            <div className="field">{t('Deliver to')}
              <AddressPicker shop={shopStop(pickup)} value={spot} onChange={setSpot} fee={fee} km={km} />
            </div>
            <label className="field">{t('Flat / house')}<input className="input" value={house} maxLength={60} onChange={e => setHouse(e.target.value)} placeholder="Flat 4B, House 21" /></label>
            <label className="field"><span>{t('Note for the rider')} <span className="opt">{t('(optional)')}</span></span><input className="input" value={note} maxLength={80} onChange={e => setNote(e.target.value)} placeholder={t('Gate code, floor, landmark')} /></label>
            {chilled && <p className="note flex items-center gap-1"><Snowflake size={13} aria-hidden="true" />{t('Chilled items go in a cool bag and this order is delivered first.')}</p>}
          </>}
          <fieldset className="m-0 grid gap-2 border-0 p-0">
            <legend className="mb-2 text-sm font-semibold">{t("Payment")}</legend>
            <div className="pay-pick">
              {payOptions.map(m => (
                <button key={m} type="button" aria-pressed={payPicked === m} onClick={() => setPay(m)}>
                  <span className="pay-pick__logo">{m === 'bKash' ? <BkashMark /> : m === 'Nagad' ? <NagadMark /> : m === 'Card' ? <><VisaMark /><MastercardMark /></> : <Banknote size={22} aria-hidden="true" />}</span>
                  <small>{m === 'Card' ? t('Visa / Mastercard') : m.startsWith('Cash') ? t(m) : m}</small>
                </button>
              ))}
            </div>
            {payPicked === 'Card' && <p className="note flex items-center gap-1"><Lock size={12} aria-hidden="true" />{t('You pay on the bank’s secure page. ShodAI never sees your card number.')}</p>}
            {(payPicked === 'bKash' || payPicked === 'Nagad') && <p className="note">{t('You approve the payment in the')} {payPicked} {t('app with your PIN.')}</p>}
          </fieldset>
          <dl className="grid gap-1 text-sm">
            <div className="flex justify-between"><dt>{t('Groceries at')} {shopName}</dt><dd className="num m-0">{money(itemsTotal)}</dd></div>
            {delivering && <div className="flex justify-between"><dt>{t('Delivery')}</dt><dd className="num m-0">{fee === 0 ? t('Free') : money(fee)}</dd></div>}
            {dealLines.length > 0 && <div className="flex justify-between"><dt>{t('Rescue deals, picked up at their own shops')}</dt><dd className="num m-0">{money(dealsTotal)}</dd></div>}
            <div className="flex justify-between text-lg"><dt className="font-semibold">{t('To pay')}</dt><dd className="num m-0 font-semibold">{money(itemsTotal + fee + dealsTotal)}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn--primary" onClick={place}>{delivering ? t('Confirm order') : t("Reserve for pickup")}</button>
            <button type="button" className="btn" onClick={() => setStep('basket')}>{t("Back to basket")}</button>
          </div>
        </>
      )}
    </Dialog>
  );
}
