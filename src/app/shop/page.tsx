'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { Heart, Plus } from 'lucide-react';
import { ChipRow, Dialog, Empty, PageHead, Tile } from '@/components/ui';
import { money } from '@/lib/logic';
import { shopPrices } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import { categories as productCategories, type Category, type Product } from '@/lib/types';

const categories: (Category | 'All' | 'Saved')[] = ['All', 'Saved', ...productCategories];

type ShopRow = ReturnType<typeof useDemo>['shops'][number];
const offers = (pid: string, shops: ShopRow[]) => shops.map(s => ({ shop: s, price: shopPrices[pid]?.[s.id] ?? null })).filter((x): x is { shop: ShopRow; price: number } => x.price != null).sort((a, b) => a.price - b.price);

export default function Discover() {
  const { t, language } = useLanguage();
  const { products, cart, setQty, favorites, toggleFavorite, notify, account, shops } = useDemo();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<(typeof categories)[number]>('All');
  const [detail, setDetail] = useState<Product | null>(null);
  const q = query.trim().toLowerCase();
  const list = products.filter(p => shopPrices[p.id]).filter(p =>
    (cat === 'All' || (cat === 'Saved' ? favorites.includes(p.id) : p.category === cat)) &&
    (!q || p.name.toLowerCase().includes(q) || p.nameBn.includes(query.trim())));

  function add(p: Product) { setQty(p.id, (cart[p.id] ?? 0) + 1); notify(`${p.name} added to your basket.`); }

  return (
    <>
      <PageHead title={language === 'bn' ? `আজ কী কিনবেন, ${account?.name.split(' ')[0]}?` : `What’s on the list, ${account?.name.split(' ')[0]}?`} sub={t("Shelf prices from four shops around Mohammadpur. Add what you need, then compare where it costs least.")} />
      <div className="mb-8 grid gap-3">
        <input className="input max-w-md" type="search" aria-label={t("Search groceries")} placeholder={t("Search: dal, ডিম, milk…")} value={query} onChange={e => setQuery(e.target.value)} />
        <ChipRow label={t("Category")}>
          {categories.map(c => <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === 'Saved' ? `${t('Saved')} (${favorites.length})` : t(c)}</button>)}
        </ChipRow>
      </div>
      {list.length === 0 ? (
        <Empty title={cat === 'Saved' ? 'Nothing saved yet. Tap the heart on a product to keep it here.' : 'No groceries match that search.'}>
          <button type="button" className="btn" onClick={() => { setQuery(''); setCat('All'); }}>{t("Show everything")}</button>
        </Empty>
      ) : (
        <ul className="stagger m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4 p-0 sm:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] sm:gap-6">
          {list.map(p => {
            const o = offers(p.id, shops);
            const fav = favorites.includes(p.id);
            return (
              <li key={p.id} className="card lift grid content-start gap-2 p-3">
                <button type="button" className="rounded-xl text-left" onClick={() => setDetail(p)} aria-label={`${p.name} details`}><Tile product={p} /></button>
                <div className="flex items-start justify-between gap-2 px-1">
                  <div>
                    <p className="font-semibold leading-tight">{t(p.name)}</p>
                    <p className="muted text-sm">{p.pack}</p>
                  </div>
                  <button type="button" className="icon-btn -mr-1 -mt-1" aria-pressed={fav} aria-label={fav ? `Unsave ${p.name}` : `Save ${p.name}`} onClick={() => toggleFavorite(p.id)}>
                    <Heart size={18} fill={fav ? 'var(--color-accent)' : 'none'} color={fav ? 'var(--color-accent)' : 'currentColor'} />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 px-1 pb-1">
                  <p className="text-sm"><span className="num block text-lg font-semibold">{money(o[0].price)}</span>at {o[0].shop.name}</p>
                  <button type="button" className="icon-btn tone-dark" aria-label={`Add ${p.name} to basket`} onClick={() => add(p)}><Plus size={18} /></button>
                </div>
                {cart[p.id] ? <p className="px-1 text-xs font-semibold">{cart[p.id]} in basket</p> : null}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!detail} onClose={() => setDetail(null)} title={detail ? `${t(detail.name)}, ${detail.pack}` : 'Product'}>
        {detail && <>
          <Tile product={detail} />
          <p>{detail.category}. Shelf prices for the same pack size at each shop.</p>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>{t("Shop")}</th><th>{t("Distance")}</th><th className="r">{t("Price")}</th></tr></thead>
            <tbody>{shops.map(s => { const pr = shopPrices[detail.id]?.[s.id]; return <tr key={s.id}><td className="font-semibold">{s.name}</td><td>{s.distanceKm} {t("km")}</td><td className="r">{pr == null ? 'Not stocked' : money(pr)}</td></tr>; })}</tbody>
          </table></div>
          <button type="button" className="btn btn--primary justify-self-start" onClick={() => { add(detail); setDetail(null); }}>{t("Add to basket")}</button>
        </>}
      </Dialog>
    </>
  );
}
