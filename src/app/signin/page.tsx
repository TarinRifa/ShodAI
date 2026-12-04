'use client';

import { LanguageSwitch, useLanguage } from '@/components/language';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ShoppingBasket, Store } from 'lucide-react';
import { PhotoBackdrop } from '@/components/photo-backdrop';
import { AreaList, emptyShop, ShopFields } from '@/components/shop-fields';
import { initials } from '@/components/ui';
import { DEMO_PASSWORD, sampleAccounts } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Role, ShopProfile } from '@/lib/types';

const homeFor = (role: Role) => (role === 'retailer' ? '/retailer' : '/shop');

const heading = {
  signin: ['Welcome back to the counter.', 'Sign in to your shop or your basket.'],
  retailer: ['Bring your shop to ShodAI.', 'Tell us about your shop. Nearby shoppers and shops see its name, area and hours.'],
  customer: ['Fresh deals, next door.', 'Compare prices at nearby shops and catch markdowns before they expire.'],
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
  const [error, setError] = useState('');

  // #retailer / #customer fill in that quick-access account; #create, #create-retailer and #create-customer open sign-up.
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1);
      if (h === 'retailer' || h === 'customer') { setMode('signin'); setRole(h); setEmail(sampleAccounts[h].email); setPassword(DEMO_PASSWORD); }
      if (h.startsWith('create')) { setMode('register'); setRole(h === 'create-customer' ? 'customer' : 'retailer'); }
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = mode === 'signin'
      ? signIn(email, password)
      : register({ name, email, password, role, phone, area: role === 'retailer' ? shop.area : area, shop: role === 'retailer' ? shop : undefined });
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
        <Link href="/" className="brand" aria-label="ShodAI home"><span className="brand__mark" aria-hidden="true" />ShodAI</Link>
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
          {(['retailer', 'customer'] as const).map(r => (
            <button key={r} type="button" className="quick" onClick={() => pickSample(r)} aria-pressed={mode === 'signin' && email === sampleAccounts[r].email}>
              <span className="avatar" aria-hidden="true">{initials(sampleAccounts[r].name)}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{sampleAccounts[r].name}</span>
                <small>{r === 'retailer' ? `Shop owner, ${sampleAccounts.retailer.shop?.name}` : `Shopper, ${sampleAccounts.customer.area}`}</small>
              </span>
              {r === 'retailer' ? <Store size={18} aria-hidden="true" /> : <ShoppingBasket size={18} aria-hidden="true" />}
            </button>
          ))}
        </section>
      </aside>

      <main className="auth__main">
        <div className="auth__form">
          <div className="mb-4 flex justify-end"><LanguageSwitch /></div>
          {account && (
            <div className="panel flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">Signed in as <strong>{account.name}</strong> ({account.role === 'retailer' ? 'shop owner' : 'shopper'}).</p>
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
                </div>
              </fieldset>
            )}

            <section className="card form-section" aria-labelledby="you-title">
              <h2 id="you-title">{mode === 'signin' ? t('Your account') : role === 'retailer' ? t('About you') : t('Your details')}</h2>
              <div className="form-grid">
                {mode === 'register' && <>
                  <label className="field span-2">{t("Full name")}<input className="input" name="name" autoComplete="name" maxLength={60} required value={name} onChange={e => setName(e.target.value)} placeholder="Rina Khatun" /></label>
                  <label className="field"><span>{t("Mobile number")} {role === 'customer' && <span className="opt">{t("(optional)")}</span>}</span><input className="input" type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={16} required={role === 'retailer'} value={phone} onChange={e => setPhone(e.target.value)} placeholder="01712-345678" /></label>
                  {role === 'customer' && <label className="field"><span>{t("Your area")} <span className="opt">{t("(optional)")}</span></span><input className="input" name="area" list="areas" maxLength={60} value={area} onChange={e => setArea(e.target.value)} placeholder="Mohammadpur" /></label>}
                </>}
                <label className={`field ${mode === 'signin' || role === 'customer' ? 'span-2' : ''}`}>{t("Email")}<input className="input" type="email" name="email" autoComplete="email" maxLength={254} required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
                <label className="field span-2">{t("Password")}<input className="input" type="password" name="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required value={password} onChange={e => setPassword(e.target.value)} />{mode === 'register' && <small>{t("At least 8 characters.")}</small>}</label>
              </div>
            </section>

            {mode === 'register' && role === 'retailer' && (
              <section className="card form-section" aria-labelledby="shop-title">
                <h2 id="shop-title"><Store size={18} className="text-[var(--color-accent)]" aria-hidden="true" />{t("Your shop")}</h2>
                <ShopFields value={shop} onChange={setShop} />
              </section>
            )}
            <AreaList />

            <p className="min-h-[1lh] text-sm" role="alert">{error && <span className="error-text">{error}</span>}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="btn btn--primary btn--lg">{mode === 'signin' ? t('Sign in') : role === 'retailer' ? t('Create shop account') : t('Create account')}</button>
              <button type="button" className="btn btn--quiet" onClick={() => switchMode(mode === 'signin' ? 'register' : 'signin')}>{mode === 'signin' ? t('New here? Create an account') : t('Already have an account? Sign in')}</button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
