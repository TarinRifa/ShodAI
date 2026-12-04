'use client';

import { useLanguage } from '@/components/language';

import { dhakaAreas } from '@/lib/mock-data';
import { shopTypes, type ShopProfile, type ShopType } from '@/lib/types';

export const emptyShop: ShopProfile = { name: '', type: 'Grocery', area: '', address: '', hours: '', licence: '' };

/** Area suggestions for any area field on the page; render once. */
export const AreaList = () => <datalist id="areas">{dhakaAreas.map(a => <option key={a} value={a} />)}</datalist>;

/** The shop details a shop owner gives at sign-up and edits on their profile. */
export function ShopFields({ value, onChange, locationControl }: { value: ShopProfile; onChange: (next: ShopProfile) => void; locationControl?: React.ReactNode }) {
  const { t } = useLanguage();
  const set = (k: Exclude<keyof ShopProfile, 'location'>) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="form-grid">
      <label className="field span-2">{t("Shop name")}<input className="input" name="shop-name" autoComplete="organization" maxLength={80} required value={value.name} onChange={set('name')} placeholder="Rina General Store" /></label>
      <label className="field">{t("Type of shop")}
        <select className="input" name="shop-type" value={value.type} onChange={e => onChange({ ...value, type: e.target.value as ShopType })}>
          {shopTypes.map(t => <option key={t}>{t}</option>)}
        </select>
      </label>
      <label className="field">{t("Area")}<input className="input" name="shop-area" list="areas" maxLength={60} required value={value.area} onChange={set('area')} placeholder="Mohammadpur" /></label>
      <label className="field span-2">{t("Street address")}<textarea className="input" name="shop-address" autoComplete="street-address" maxLength={200} required rows={2} value={value.address} onChange={set('address')} placeholder="House, road, block, area, Dhaka" /></label>
      {locationControl}
      <label className="field"><span>{t("Opening hours")} <span className="opt">{t("(optional)")}</span></span><input className="input" name="shop-hours" maxLength={40} value={value.hours} onChange={set('hours')} placeholder="8 am – 10 pm" /></label>
      <label className="field"><span>{t("Trade licence no.")} <span className="opt">{t("(optional)")}</span></span><input className="input" name="shop-licence" maxLength={40} value={value.licence} onChange={set('licence')} /></label>
    </div>
  );
}
