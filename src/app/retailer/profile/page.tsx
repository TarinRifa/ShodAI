'use client';

import { useLanguage } from '@/components/language';

import { useState, type FormEvent } from 'react';
import { MapPin, Store, UserRound } from 'lucide-react';
import { AreaList, emptyShop, ShopFields } from '@/components/shop-fields';
import { ShopLocationPicker } from '@/components/shop-location-picker';
import { Dialog, initials, PageHead } from '@/components/ui';
import { useDemo } from '@/lib/store';
import type { Account, ShopProfile } from '@/lib/types';

export default function RetailerProfile() {
  const { account } = useDemo();
  if (!account) return null;
  return <ProfileForm key={account.email} account={account} />;
}

function ProfileForm({ account }: { account: Account }) {
  const { t } = useLanguage();
  const { updateProfile, notify, signOut } = useDemo();
  const [name, setName] = useState(account.name);
  const [phone, setPhone] = useState(account.phone ?? '');
  const [shop, setShop] = useState<ShopProfile>(account.shop ?? emptyShop);
  const [error, setError] = useState('');
  const [pinOpen, setPinOpen] = useState(false);
  const [pinChanged, setPinChanged] = useState(false);

  function save(e: FormEvent) {
    e.preventDefault();
    const problem = updateProfile({ name, phone, area: shop.area, shop });
    setError(problem ?? '');
    if (!problem) {
      setPinChanged(false);
      notify('Profile saved.');
    }
  }

  return (
    <>
      <PageHead title={t("Profile")} sub={t("Your shop and how to reach you. Changes show across your workspace.")} />
      <div className="profile">
        <aside className="profile-card on-night" aria-label="Shop card preview">
          <span className="avatar" aria-hidden="true">{initials(shop.name || name || 'R')}</span>
          <div className="grid gap-2">
            <h2>{shop.name || 'Your shop'}</h2>
            <span className="tag justify-self-start">{shop.type}</span>
          </div>
          <dl>
            <div><dt>{t("Owner")}</dt><dd>{name || '—'}</dd></div>
            <div><dt>{t("Address")}</dt><dd>{shop.address || '—'}</dd></div>
            <div><dt>{t("Open")}</dt><dd>{shop.hours || 'Hours not set'}</dd></div>
            <div><dt>{t("Mobile")}</dt><dd className="num">{phone || '—'}</dd></div>
          </dl>
        </aside>
        <form className="grid gap-4" onSubmit={save} noValidate aria-label="Edit profile">
          <section className="card form-section" aria-labelledby="shop-title">
            <h2 id="shop-title"><Store size={18} className="text-[var(--color-accent)]" aria-hidden="true" />{t("Your shop")}</h2>
            <ShopFields value={shop} onChange={setShop} locationControl={
              <div className="span-2 flex flex-wrap items-center gap-3">
                <button type="button" className="btn" onClick={() => setPinOpen(true)}><MapPin size={16} aria-hidden="true" />{shop.location ? t('Edit pin') : t('Set shop location')}</button>
                <span className="note" role="status">{pinChanged ? t('Pin confirmed. Save your profile to apply it.') : shop.location ? t('Shop pin saved.') : t('Add your pin so customers can find this shop by distance.')}</span>
              </div>
            } />
          </section>
          <section className="card form-section" aria-labelledby="owner-title">
            <h2 id="owner-title"><UserRound size={18} className="text-[var(--color-accent)]" aria-hidden="true" />{t("Owner")}</h2>
            <div className="form-grid">
              <label className="field span-2">{t("Full name")}<input className="input" name="name" autoComplete="name" maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
              <label className="field">{t("Mobile number")}<input className="input" type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={16} value={phone} onChange={e => setPhone(e.target.value)} placeholder="01712-345678" /></label>
              <label className="field">{t("Email")}<input className="input" type="email" value={account.email} readOnly aria-describedby="email-note" /><small id="email-note">{t("Your sign-in email can’t be changed here.")}</small></label>
            </div>
          </section>
          <AreaList />
          <p className="min-h-[1lh] text-sm" role="alert">{error && <span className="error-text">{error}</span>}</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn--primary btn--lg">{t("Save profile")}</button>
            <button type="button" className="btn btn--lg" onClick={signOut}>{t("Sign out")}</button>
          </div>
        </form>
      </div>
      <Dialog open={pinOpen} onClose={() => setPinOpen(false)} title={t("Set shop location")}>
        {pinOpen && <ShopLocationPicker area={shop.area} location={shop.location} onConfirm={location => {
          setShop(current => ({ ...current, location }));
          setPinChanged(true);
          setPinOpen(false);
        }} />}
      </Dialog>
    </>
  );
}
