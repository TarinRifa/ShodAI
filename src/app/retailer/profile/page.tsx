'use client';

import { useState, type FormEvent } from 'react';
import { Store, UserRound } from 'lucide-react';
import { AreaList, emptyShop, ShopFields } from '@/components/shop-fields';
import { initials, PageHead } from '@/components/ui';
import { useDemo } from '@/lib/store';
import type { Account, ShopProfile } from '@/lib/types';

export default function RetailerProfile() {
  const { account } = useDemo();
  if (!account) return null;
  return <ProfileForm key={account.email} account={account} />;
}

function ProfileForm({ account }: { account: Account }) {
  const { updateProfile, notify, signOut } = useDemo();
  const [name, setName] = useState(account.name);
  const [phone, setPhone] = useState(account.phone ?? '');
  const [shop, setShop] = useState<ShopProfile>(account.shop ?? emptyShop);
  const [error, setError] = useState('');

  function save(e: FormEvent) {
    e.preventDefault();
    const problem = updateProfile({ name, phone, area: shop.area, shop });
    setError(problem ?? '');
    if (!problem) notify('Profile saved.');
  }

  return (
    <>
      <PageHead title="Profile" sub="Your shop and how to reach you. Changes show across your workspace." />
      <div className="profile">
        <aside className="profile-card on-night" aria-label="Shop card preview">
          <span className="avatar" aria-hidden="true">{initials(shop.name || name || 'R')}</span>
          <div className="grid gap-2">
            <h2>{shop.name || 'Your shop'}</h2>
            <span className="tag justify-self-start">{shop.type}</span>
          </div>
          <dl>
            <div><dt>Owner</dt><dd>{name || '—'}</dd></div>
            <div><dt>Address</dt><dd>{shop.address || '—'}</dd></div>
            <div><dt>Open</dt><dd>{shop.hours || 'Hours not set'}</dd></div>
            <div><dt>Mobile</dt><dd className="num">{phone || '—'}</dd></div>
          </dl>
        </aside>
        <form className="grid gap-4" onSubmit={save} noValidate aria-label="Edit profile">
          <section className="card form-section" aria-labelledby="shop-title">
            <h2 id="shop-title"><Store size={18} className="text-[var(--color-accent)]" aria-hidden="true" />Your shop</h2>
            <ShopFields value={shop} onChange={setShop} />
          </section>
          <section className="card form-section" aria-labelledby="owner-title">
            <h2 id="owner-title"><UserRound size={18} className="text-[var(--color-accent)]" aria-hidden="true" />Owner</h2>
            <div className="form-grid">
              <label className="field span-2">Full name<input className="input" name="name" autoComplete="name" maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
              <label className="field">Mobile number<input className="input" type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={16} value={phone} onChange={e => setPhone(e.target.value)} placeholder="01712-345678" /></label>
              <label className="field">Email<input className="input" type="email" value={account.email} readOnly aria-describedby="email-note" /><small id="email-note">Your sign-in email can’t be changed here.</small></label>
            </div>
          </section>
          <AreaList />
          <p className="min-h-[1lh] text-sm" role="alert">{error && <span className="error-text">{error}</span>}</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn--primary btn--lg">Save changes</button>
            <button type="button" className="btn btn--lg" onClick={signOut}>Sign out</button>
          </div>
        </form>
      </div>
    </>
  );
}
