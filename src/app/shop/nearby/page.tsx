'use client';

import { useLanguage } from '@/components/language';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock3, LocateFixed, MapPin, Store } from 'lucide-react';
import { Empty, PageHead } from '@/components/ui';
import { areaCenters, defaultArea, distanceKm, extraNearbyShops, isCoordinates, matchArea, searchAreas, searchRadiusKm, shopLocations, type SearchArea } from '@/lib/locations';
import { DEMO_TODAY, OWN_SHOP_ID, otherDeals, shops } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Coordinates } from '@/lib/types';

export default function Nearby() {
  const { t, language } = useLanguage();
  const { account, shopProfiles, batches, products, offers } = useDemo();
  const [selectedArea, setSelectedArea] = useState<SearchArea>();
  const [location, setLocation] = useState<Coordinates>();
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');
  const [dealsOnly, setDealsOnly] = useState(false);
  const locationRequest = useRef(0);
  const area = selectedArea ?? matchArea(account?.area) ?? defaultArea;
  const origin = location ?? areaCenters[area];

  const listings = [
    ...shops.filter(shop => !shopProfiles.some(profile => profile.id === shop.id)).map(shop => ({ ...shop, location: shopLocations[shop.id] })),
    ...extraNearbyShops,
    ...shopProfiles.map(({ id, shop }) => {
      const sample = shops.find(item => item.id === id);
      const sampleLocation = sample && matchArea(sample.area) === matchArea(shop.area) ? shopLocations[id] : undefined;
      return { id, ...shop, location: shop.location ?? sampleLocation };
    }),
  ];
  const nearbyShops = listings.flatMap(shop => {
    if (!shop.location) return [];
    const distance = distanceKm(origin, shop.location);
    return distance <= searchRadiusKm ? [{ ...shop, distance }] : [];
  }).sort((first, second) => first.distance - second.distance);

  const activeDeals = [
    ...otherDeals.filter(deal => deal.qty > 0 && deal.expiresOn >= DEMO_TODAY),
    ...batches.filter(batch => batch.qty > 0 && batch.expiresOn >= DEMO_TODAY && offers[batch.id]?.published !== undefined)
      .map(batch => ({ id: batch.id, shopId: OWN_SHOP_ID, productId: batch.productId })),
  ];

  const shopsWithDeals = nearbyShops.filter(shop => activeDeals.some(deal => deal.shopId === shop.id));
  const results = dealsOnly ? shopsWithDeals : nearbyShops;

  function chooseArea(next: SearchArea) {
    locationRequest.current++;
    setSelectedArea(next);
    setLocation(undefined);
    setLocating(false);
    setMessage('');
  }

  function useMyLocation() {
    const request = ++locationRequest.current;
    function fallBack(reason: string) {
      if (request !== locationRequest.current) return;
      setLocation(undefined);
      setLocating(false);
      setMessage(reason);
    }
    if (!navigator.geolocation) {
      fallBack('Location is unavailable in this browser. Choose an area to find shops.');
      return;
    }
    setLocating(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (request !== locationRequest.current) return;
      const point = { lat: coords.latitude, lng: coords.longitude };
      if (!isCoordinates(point)) {
        fallBack('Could not find your location. Choose an area to find shops.');
        return;
      }
      setLocation(point);
      setLocating(false);
    }, error => {
      fallBack(error.code === 1
        ? 'Location access is off. Choose an area to find shops.'
        : 'Could not find your location. Choose an area to find shops.');
    }, { timeout: 10000 });
  }

  return (
    <>
      <PageHead title={t("Shops near you")} sub={t("Find shops and rescue deals within 1 km. The directory includes demo shops.")} />
      <section className="mb-6 border-b border-rule pb-5" aria-label="Search location">
        <div className="flex flex-wrap items-end gap-3">
          <label className="field min-w-0 grow sm:max-w-sm">{t("Search near")}
            <select className="input" value={location ? '' : area} onChange={e => chooseArea(e.target.value as SearchArea)}>
              {location && <option value="" disabled>{t("Your current location")}</option>}
              {searchAreas.map(item => <option key={item} value={item}>{t(item)}</option>)}
            </select>
          </label>
          <button type="button" className="btn" onClick={useMyLocation} disabled={locating}>
            <LocateFixed size={16} aria-hidden="true" />{locating ? t('Locating…') : t('Use my location')}
          </button>
        </div>
        {message && <p className="note mt-3" role="status">{t(message)}</p>}
      </section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div aria-live="polite">
          <h2 className="section-title">{language === 'bn' ? `${location ? 'আপনার কাছাকাছি' : t(area) + ' এলাকায়'} ${results.length}টি দোকান` : `${results.length} ${results.length === 1 ? 'shop' : 'shops'} ${location ? 'near your location' : `near ${area}`}`}</h2>
          <p className="note">{language === 'bn' ? `কাছের দোকান আগে দেখানো হচ্ছে। দূরত্ব ${location ? 'আপনার অবস্থান' : 'এলাকার কেন্দ্র'} থেকে সরাসরি মাপা।` : `Nearest first · Straight-line distance from ${location ? 'your location' : 'the area centre'}`}</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter shops">
          <button type="button" className="chip" aria-pressed={!dealsOnly} onClick={() => setDealsOnly(false)}>{t("All shops (")}{nearbyShops.length})</button>
          <button type="button" className="chip" aria-pressed={dealsOnly} onClick={() => setDealsOnly(true)}>{t("With deals (")}{shopsWithDeals.length})</button>
        </div>
      </div>
      {nearbyShops.length === 0 ? (
        <Empty title={t("No shops within 1 km.")}>
          <button type="button" className="btn" onClick={() => { chooseArea(defaultArea); setDealsOnly(false); }}>{t("Explore Mohammadpur demo shops")}</button>
        </Empty>
      ) : results.length === 0 ? (
        <Empty title={t("No rescue deals in this area.")}><button type="button" className="btn" onClick={() => setDealsOnly(false)}>{t("Show all nearby shops")}</button></Empty>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 lg:grid-cols-2">
          {results.map(shop => {
            const deals = activeDeals.filter(deal => deal.shopId === shop.id);
            return (
              <li key={shop.id} className="card flex min-w-0 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="tone-paper grid size-10 shrink-0 place-items-center rounded-lg"><Store size={20} aria-hidden="true" /></span>
                    <div><h3 className="text-lg font-semibold">{shop.name}</h3><p className="muted text-sm">{t(shop.area)}</p></div>
                  </div>
                  <span className="tag">{Math.round(shop.distance * 1000)} {t("m")}</span>
                </div>
                <p className="mt-4 flex items-center gap-2 text-sm"><Clock3 size={15} aria-hidden="true" />{shop.hours || t('Hours unavailable')}</p>
                <p className="mt-2 mb-4 text-sm">
                  {deals.length ? <><strong>{language === 'bn' ? `${deals.length}টি অফার` : `${deals.length} active ${deals.length === 1 ? 'deal' : 'deals'}`}</strong> · {deals.map(deal => products.find(product => product.id === deal.productId)?.name).filter(Boolean).join(', ')}</> : <span className="muted">{t("No active deals")}</span>}
                </p>
                <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-rule pt-3">
                  {shop.location && <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${shop.location.lat},${shop.location.lng}`} target="_blank" rel="noreferrer" aria-label={`View ${shop.name} on Google Maps (opens in a new tab)`}><MapPin size={15} aria-hidden="true" />{t("View on map")}</a>}
                  {deals.length > 0 && <Link className="btn btn--quiet" href="/shop/deals">{t("Browse rescue deals")} <ArrowUpRight size={15} aria-hidden="true" /></Link>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
