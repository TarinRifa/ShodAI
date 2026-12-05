'use client';

import { BrandName, LanguageSwitch, useLanguage } from '@/components/language';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Motorbike, ShoppingBasket, Store } from 'lucide-react';
import { vehicleIcon } from '@/components/delivery';
import { PhotoBackdrop } from '@/components/photo-backdrop';
import { AreaList, emptyShop, ShopFields } from '@/components/shop-fields';
import { initials } from '@/components/ui';
import { DEMO_PASSWORD, sampleAccounts } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import { vehicleTypes, type Role, type ShopProfile, type VehicleType } from '@/lib/types';

const homeFor = (role: Role) => (role === 'retailer' ? '/retailer' : role === 'rider' ? '/rider' : '/shop');
const roleName = { retailer: 'shop owner', customer: 'shopper', rider: 'rider' } as const;
const needsPlate = (v: VehicleType) => v === 'Motorbike' || v === 'Electric scooter';

const heading = {
  signin: ['Welcome back to the counter.', 'Sign in to your shop or your basket.'],
  retailer: ['Bring your shop to ShodAI.', 'Tell us about your shop. Nearby shoppers and shops see its name, area and hours.'],
  customer: ['Fresh deals, next door.', 'Compare prices at nearby shops and catch markdowns before they expire.'],
  rider: ['Ride for your neighbourhood.', 'Collect orders from nearby shops and bring them to the door. Go online when you are free and earn on every trip.'],
} as const;

export default function SignIn() {
  const { t } = useLanguage();
  const { account, signIn, register, signOut } = useDemo();
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [role, setRole] = useState<Role>('retailer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [shop, setShop] = useState<ShopProfile>(emptyShop);
  const [nid, setNid] = useState('');
  const [vehicle, setVehicle] = useState<VehicleType>('Motorbike');
  const [plate, setPlate] = useState('');
  const [error, setError] = useState('');

  // #retailer / #customer fill in that quick-access account; #create, #create-retailer and #create-customer open sign-up.
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1);
      if (h === 'retailer' || h === 'customer' || h === 'rider') { setMode('signin'); setRole(h); setEmail(sampleAccounts[h].email); setPassword(DEMO_PASSWORD); }
      if (h.startsWith('create')) { setMode('register'); setRole(h === 'create-customer' ? 'customer' : h === 'create-rider' ? 'rider' : 'retailer'); }
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = mode === 'signin'
      ? signIn(email, password)
      : register({ name, email, password, role, phone, area: role === 'retailer' ? shop.area : area, shop: role === 'retailer' ? shop : undefined, rider: role === 'rider' ? { nid, vehicle, plate } : undefined });
    if (typeof result === 'string') { setError(result); return; }
    router.push(homeFor(result.role));
  }

  function pickSample(r: Role) {
    setMode('signin'); setRole(r); setEmail(sampleAccounts[r].email); setPassword(DEMO_PASSWORD); setError('');
  }
  function switchMode(m: 'signin' | 'register') { setMode(m); setError(''); if (m === 'register') { setEmail(''); setPassword(''); } }

  const [title, lead] = heading[mode === 'signin' ? 'signin' : role];

  return (
    <div className="auth">
      <aside className="auth__side on-night">
        <PhotoBackdrop />
        <Link href="/" className="brand" aria-label="ShodAI home"><span className="brand__mark" aria-hidden="true" /><BrandName /></Link>
        <div>
          <h1 key={title} className="motion-safe:animate-[rise_var(--dur-long)_var(--ease-out)_both]">{t(title)}</h1>
          <p className="lead">{t(lead)}</p>
        </div>
        <div className="auth__tags" aria-hidden="true">
          <div className="scene__tag" style={{ left: 0, top: 10, '--rz': '-3deg' } as React.CSSProperties}><b lang="bn">টমেটো</b><span>{t("Tomatoes, 1 kg")}</span><span className="tag tone-leaf">{t("Fresh today")}</span></div>
          <div className="scene__tag" style={{ left: 170, top: 30, '--rz': '2deg', animationDelay: '-2.5s' } as React.CSSProperties}><b lang="bn">মিষ্টি দই</b><span>{t("Sweet yogurt, 500 g")}</span><span className="tag tone-accent">{t("20% off")}</span></div>
        </div>
        <section className="mt-auto grid gap-2" aria-labelledby="quick-title">
          <h2 id="quick-title" className="auth__label">{t("Quick access")}</h2>
          {(['retailer', 'customer', 'rider'] as const).map(r => (
            <button key={r} type="button" className="quick" onClick={() => pickSample(r)} aria-pressed={mode === 'signin' && email === sampleAccounts[r].email}>
              <span className="avatar" aria-hidden="true">{initials(sampleAccounts[r].name)}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{sampleAccounts[r].name}</span>
                <small>{r === 'retailer' ? `${t('Shop owner')}, ${sampleAccounts.retailer.shop?.name}` : r === 'rider' ? `${t('Rider')}, ${t(sampleAccounts.rider.rider!.vehicle)}` : `${t('Shopper')}, ${sampleAccounts.customer.area}`}</small>
              </span>
              {r === 'retailer' ? <Store size={18} aria-hidden="true" /> : r === 'rider' ? <Motorbike size={18} aria-hidden="true" /> : <ShoppingBasket size={18} aria-hidden="true" />}
            </button>
          ))}
        </section>
      </aside>

      <main className="auth__main">
        <div className="auth__form">
          <div className="mb-4 flex justify-end"><LanguageSwitch /></div>
          {account && (
            <div className="panel flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">Signed in as <strong>{account.name}</strong> ({roleName[account.role]}).</p>
              <div className="flex gap-2">
                <Link className="btn btn--dark" href={homeFor(account.role)}>{t("Open my workspace")}</Link>
                <button type="button" className="btn" onClick={signOut}>{t("Sign out")}</button>
              </div>
            </div>
          )}
          <div className="segmented justify-self-start" role="group" aria-label={t("Form")}>
            <button type="button" aria-pressed={mode === 'signin'} onClick={() => switchMode('signin')}>{t("Sign in")}</button>
            <button type="button" aria-pressed={mode === 'register'} onClick={() => switchMode('register')}>{t("Create account")}</button>
          </div>

          <form className="grid gap-4" onSubmit={submit} noValidate aria-label={mode === 'signin' ? 'Sign in' : 'Create account'}>
            {mode === 'register' && (
              <fieldset className="m-0 border-0 p-0">
                <legend className="mb-2 text-sm font-semibold text-[var(--color-ink-2)]">{t("I am joining as")}</legend>
                <div className="role-pick">
                  <button type="button" aria-pressed={role === 'retailer'} onClick={() => setRole('retailer')}><Store size={20} aria-hidden="true" /><strong>{t("Shop owner")}</strong><span>{t("Grocery, pharmacy or super shop")}</span></button>
                  <button type="button" aria-pressed={role === 'customer'} onClick={() => setRole('customer')}><ShoppingBasket size={20} aria-hidden="true" /><strong>{t("Shopper")}</strong><span>{t("Buy from shops near you")}</span></button>
                  <button type="button" aria-pressed={role === 'rider'} onClick={() => setRole('rider')}><Motorbike size={20} aria-hidden="true" /><strong>{t("Rider")}</strong><span>{t("Deliver for shops near you")}</span></button>
                </div>
              </fieldset>
            )}

            <section className="card form-section" aria-labelledby="you-title">
              <h2 id="you-title">{mode === 'signin' ? t('Your account') : role === 'customer' ? t('Your details') : t('About you')}</h2>
              <div className="form-grid">
                {mode === 'register' && <>
                  <label className="field span-2">{t("Full name")}<input className="input" name="name" autoComplete="name" maxLength={60} required value={name} onChange={e => setName(e.target.value)} placeholder="Rina Khatun" /></label>
                  <label className="field"><span>{t("Mobile number")} {role === 'customer' && <span className="opt">{t("(optional)")}</span>}</span><input className="input" type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={16} required={role !== 'customer'} value={phone} onChange={e => setPhone(e.target.value)} placeholder="01712-345678" /></label>
                  {role === 'rider' && <label className="field">{t("NID number")}<input className="input" name="nid" inputMode="numeric" maxLength={21} required value={nid} onChange={e => setNid(e.target.value)} placeholder="1993261547" /><small>{t("10, 13 or 17 digits. Shops see only the last 4.")}</small></label>}
                  {role !== 'retailer' && <label className={`field ${role === 'rider' ? 'span-2' : ''}`}><span>{role === 'rider' ? t('Area you ride in') : t("Your area")} <span className="opt">{t("(optional)")}</span></span><input className="input" name="area" list="areas" maxLength={60} value={area} onChange={e => setArea(e.target.value)} placeholder="Mohammadpur" /></label>}
                </>}
                <label className={`field ${mode === 'signin' || role !== 'retailer' ? 'span-2' : ''}`}>{t("Email")}<input className="input" type="email" name="email" autoComplete="email" maxLength={254} required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
                <label className="field span-2">{t("Password")}<input className="input" type="password" name="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required value={password} onChange={e => setPassword(e.target.value)} />{mode === 'register' && <small>{t("At least 8 characters.")}</small>}</label>
              </div>
            </section>

            {mode === 'register' && role === 'rider' && (
              <section className="card form-section" aria-labelledby="ride-title">
                <h2 id="ride-title"><Motorbike size={18} className="text-[var(--color-accent)]" aria-hidden="true" />{t("Your vehicle")}</h2>
                <div className="vehicle-pick" role="group" aria-label={t("Vehicle type")}>
                  {vehicleTypes.map(v => { const Icon = vehicleIcon[v]; return (
                    <button key={v} type="button" aria-pressed={vehicle === v} onClick={() => setVehicle(v)}><Icon size={26} aria-hidden="true" /><span>{t(v)}</span></button>
                  ); })}
                </div>
                {needsPlate(vehicle) && <label className="field">{t("Registration plate")} <input className="input" name="plate" maxLength={30} value={plate} onChange={e => setPlate(e.target.value)} placeholder="Dhaka Metro-HA 12-3456" /><small>{t("Shown to the shop and the customer so they can recognise you.")}</small></label>}
              </section>
            )}
            {mode === 'register' && role === 'retailer' && (
              <section className="card form-section" aria-labelledby="shop-title">
                <h2 id="shop-title"><Store size={18} className="text-[var(--color-accent)]" aria-hidden="true" />{t("Your shop")}</h2>
                <ShopFields value={shop} onChange={setShop} />
              </section>
            )}
            <AreaList />

            <p className="min-h-[1lh] text-sm" role="alert">{error && <span className="error-text">{error}</span>}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="btn btn--primary btn--lg">{mode === 'signin' ? t('Sign in') : role === 'retailer' ? t('Create shop account') : role === 'rider' ? t('Create rider account') : t('Create account')}</button>
              <button type="button" className="btn btn--quiet" onClick={() => switchMode(mode === 'signin' ? 'register' : 'signin')}>{mode === 'signin' ? t('New here? Create an account') : t('Already have an account? Sign in')}</button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
