'use client';

import { useLanguage } from '@/components/language';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { UserRound } from 'lucide-react';
import { AreaList } from '@/components/shop-fields';
import { initials, PageHead, Tile } from '@/components/ui';
import { useDemo } from '@/lib/store';
import type { Account } from '@/lib/types';

export default function ShopperProfile() {
  const { account } = useDemo();
  if (!account) return null;
  return <ProfileForm key={account.email} account={account} />;
}

function ProfileForm({ account }: { account: Account }) {
  const { t } = useLanguage();
  const { updateProfile, notify, signOut, favorites, products, cart, dealLines } = useDemo();
  const [name, setName] = useState(account.name);
  const [phone, setPhone] = useState(account.phone ?? '');
  const [area, setArea] = useState(account.area ?? '');
  const [error, setError] = useState('');
  const saved = products.filter(p => favorites.includes(p.id));
  const inBasket = Object.values(cart).reduce((a, b) => a + b, 0) + dealLines.reduce((a, l) => a + l.qty, 0);

  function save(e: FormEvent) {
    e.preventDefault();
    const problem = updateProfile({ name, phone, area });
    setError(problem ?? '');
    if (!problem) notify('Profile saved.');
  }

  return (
    <>
      <PageHead title={t("Your profile")} sub={t("How shops reach you when you reserve a pickup.")} />
      <div className="profile">
        <aside className="profile-card side-card--leaf" aria-label={t("Profile summary")}>
          <span className="avatar" aria-hidden="true">{initials(name || 'S')}</span>
          <h2>{name || 'Shopper'}</h2>
          <dl>
            <div><dt>{t("Area")}</dt><dd>{area || 'Not set'}</dd></div>
            <div><dt>{t("Mobile")}</dt><dd className="num">{phone || 'Not set'}</dd></div>
            <div><dt>{t("In your basket")}</dt><dd className="num">{inBasket} item{inBasket === 1 ? '' : 's'}</dd></div>
          </dl>
        </aside>
        <div className="grid gap-4">
          <form className="grid gap-4" onSubmit={save} noValidate aria-label="Edit profile">
            <section className="card form-section" aria-labelledby="you-title">
              <h2 id="you-title"><UserRound size={18} className="text-[var(--color-accent)]" aria-hidden="true" />{t("Your details")}</h2>
              <div className="form-grid">
                <label className="field span-2">{t("Full name")}<input className="input" name="name" autoComplete="name" maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
                <label className="field"><span>{t("Mobile number")} <span className="opt">{t("(optional)")}</span></span><input className="input" type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={16} value={phone} onChange={e => setPhone(e.target.value)} placeholder="01712-345678" /></label>
                <label className="field"><span>{t("Your area")} <span className="opt">{t("(optional)")}</span></span><input className="input" name="area" list="areas" maxLength={60} value={area} onChange={e => setArea(e.target.value)} placeholder="Mohammadpur" /></label>
                <label className="field span-2">{t("Email")}<input className="input" type="email" value={account.email} readOnly aria-describedby="email-note" /><small id="email-note">{t("Your sign-in email can’t be changed here.")}</small></label>
              </div>
            </section>
            <AreaList />
            <p className="min-h-[1lh] text-sm" role="alert">{error && <span className="error-text">{error}</span>}</p>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn btn--primary btn--lg">{t("Save changes")}</button>
              <button type="button" className="btn btn--lg" onClick={signOut}>{t("Sign out")}</button>
            </div>
          </form>
          <section className="card form-section" aria-labelledby="saved-title">
            <h2 id="saved-title">{t("Saved products")}</h2>
            {saved.length === 0
              ? <p className="muted text-sm">Nothing saved yet. Tap the heart on a product in <Link className="text-[var(--color-accent-deep)]" href="/shop">{t("Discover")}</Link>.</p>
              : <ul className="m-0 grid list-none gap-3 p-0">{saved.map(p => <li key={p.id} className="flex items-center gap-3"><Tile product={p} small /><span className="text-sm"><span className="block font-medium">{t(p.name)}</span><span className="muted">{p.pack}</span></span></li>)}</ul>}
          </section>
        </div>
      </div>
    </>
  );
}
