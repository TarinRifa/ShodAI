'use client';

import { useLanguage } from '@/components/language';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CheckCheck, ChevronLeft, ChevronRight, X } from 'lucide-react';
import Image from 'next/image';
import { useDemo } from '@/lib/store';
import { formatDate, returnBy } from '@/lib/logic';
import { DEMO_TODAY } from '@/lib/mock-data';
import type { Batch, Category, Product } from '@/lib/types';

/** A row of chips that scrolls sideways, with arrow buttons and a fade on whichever side has more. */
export function ChipRow({ label, className = '', children }: { label: string; className?: string; children: React.ReactNode }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ before: false, after: false });
  function update() {
    const el = ref.current;
    if (el) setMore({ before: el.scrollLeft > 1, after: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 });
  }
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    const watch = new ResizeObserver(update);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.7, behavior: 'smooth' });
  return (
    <div className={`chip-row ${className}`} data-before={more.before} data-after={more.after}>
      <div ref={ref} className="tabs" role="group" aria-label={label} onScroll={update}>{children}</div>
      {more.before && <button type="button" className="chip-row__btn chip-row__btn--before" aria-label={t('Scroll left')} onClick={() => scroll(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>}
      {more.after && <button type="button" className="chip-row__btn chip-row__btn--after" aria-label={t('Scroll right')} onClick={() => scroll(1)}><ChevronRight size={16} aria-hidden="true" /></button>}
    </div>
  );
}

/** Whether the product's supplier still takes this batch back, and until when. */
export function ReturnNote({ batch }: { batch: Batch }) {
  const { language } = useLanguage();
  const bn = language === 'bn';
  const s = useDemo().supplierOf(batch.productId);
  const by = returnBy(batch, s);
  const name = s?.name ?? '';
  const text = by === undefined ? (bn ? 'এই সরবরাহকারীর ফেরতের কোনো শর্ত দেওয়া নেই।' : 'No return terms on file for this supplier.')
    : by === null ? (bn ? `${name} পরের ডেলিভারিতে ফেরত নেয়।` : `${name} takes it back on the next delivery.`)
    : by < DEMO_TODAY ? (bn ? `${name}-কে ফেরতের সময় শেষ হয়েছে ${formatDate(by)}।` : `Return window with ${name} closed on ${formatDate(by)}.`)
    : (bn ? `${formatDate(by)} পর্যন্ত ${name}-কে ফেরত দেওয়া যাবে।` : `Returnable to ${name} until ${formatDate(by)}.`);
  return <p className="muted text-sm">{text}</p>;
}

/** Native <dialog>: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, title, wide = false, children }: { open: boolean; onClose: () => void; title: string; wide?: boolean; children: React.ReactNode }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`dialog ${wide ? 'dialog--wide' : ''}`} aria-labelledby="dialog-title" onClose={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      {open && <>
        <div className="dialog__head">
          <h2 id="dialog-title">{t(title)}</h2>
          <button type="button" className="icon-btn" aria-label={t("Close")} onClick={onClose}><X size={20} /></button>
        </div>
        <div className="dialog__body">{children}</div>
      </>}
    </dialog>
  );
}

const tone: Record<Category, string> = {
  Staples: 'tone-paper', 'Spices & sauces': 'tone-accent', 'Meat & fish': 'tone-accent', 'Dairy & eggs': 'tone-white', 'Bakery & snacks': 'tone-paper', Frozen: 'tone-white',
  Vegetables: 'tone-leaf', Fruit: 'tone-leaf', Drinks: 'tone-dark', 'Baby care': 'tone-white', 'Personal care': 'tone-white', Cleaning: 'tone-paper',
  'Pet care': 'tone-paper', 'Kitchen & home': 'tone-dark', 'Stationery & toys': 'tone-accent',
};

const picturedProducts = new Set([
  'rice', 'dal', 'oil', 'condensed', 'milk', 'doi', 'eggs', 'bread',
  'biscuit', 'tomato', 'potato', 'chili', 'onion', 'banana', 'tea', 'juice',
  'chicken', 'beef', 'mutton', 'duck', 'hilsa', 'pomfret', 'cauliflower', 'cabbage',
  'cucumber', 'beans', 'garlic', 'ginger', 'pineapple', 'coconut', 'apple', 'dates',
  'butter', 'ghee', 'cheese', 'tokdoi', 'lassi', 'milk-powder', 'cream', 'cake',
  'bakorkhani', 'chanachur', 'cashews', 'naru', 'noodles', 'pasta', 'soup', 'shemai',
  'cornflakes', 'oats', 'jam', 'honey', 'paratha', 'singara', 'nuggets', 'sausage',
  'fries', 'icecream', 'cola', 'water', 'malt', 'coffee', 'greentea', 'tang',
  'nazirshail', 'moog', 'chola', 'atta', 'maida', 'sugar', 'salt', 'mustard-oil',
  'custard', 'turmeric', 'chilli-powder', 'coriander', 'cumin', 'cinnamon', 'biryani-masala', 'pickle',
  'mayonnaise', 'vanilla', 'diapers', 'baby-wipes', 'formula', 'body-wash', 'shampoo', 'toothpaste',
  'hair-oil', 'handwash', 'toilet-tissue', 'napkins', 'pads', 'body-spray', 'detergent', 'laundry-soap',
  'dish-liquid', 'dish-bar', 'toilet-cleaner', 'floor-cleaner', 'air-freshener', 'insect-spray', 'garbage-bags', 'cat-food',
  'frypan', 'lunch-box', 'water-bottle', 'steel-bowl', 'dinner-plate', 'tablespoon', 'straws', 'cling-wrap',
  'foil', 'paper-plates', 'bulb', 'batteries', 'colour-pens', 'highlighter', 'colouring-book', 'toy-truck',
  'balloons',
  'chips', 'chocolate', 'candy', 'jelly', 'ketchup', 'chilli-sauce',
]);

export function Tile({ product, small, fill, children }: { product: Product; small?: boolean; fill?: string; children?: React.ReactNode }) {
  const { t } = useLanguage();
  const label = product.nameBn || product.name.slice(0, 2).toUpperCase();
  const aiPhoto = !product.photo && picturedProducts.has(product.id);
  const photo = product.photo ?? (aiPhoto ? `/photos/products/${product.id}.webp` : undefined);
  return (
    <div className={`tile ${small ? "tile--sm" : ""} ${fill ?? tone[product.category]}`} aria-hidden="true">
      {photo ? <>
        <Image src={photo} alt="" fill sizes={small ? '44px' : '310px'} className="object-contain bg-[#f3eade]" />
        {!small && <span className="relative w-fit rounded bg-white/95 px-2 py-1 text-xs font-semibold text-black">{label} · {product.pack}</span>}
        {aiPhoto && <span className="tile__ai">{t(small ? "AI" : "AI image")}</span>}
      </> : <>
        <span className="tile__bn" lang={product.nameBn ? 'bn' : 'en'}>{label}</span>
        {!small && <span className="tile__pack">{product.pack}</span>}
      </>}
      {children}
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <header className="page-head">
      <div>
        <h1>{t(title)}</h1>
        {sub && <p>{t(sub)}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Toast() {
  const { t } = useLanguage();
  const { toast, notify } = useDemo();
  if (!toast) return null;
  return (
    <div className="toast" role="status">
      <CheckCheck size={20} aria-hidden="true" />
      <span>{t(toast)}</span>
      <button type="button" className="icon-btn" aria-label={t("Dismiss")} onClick={() => notify('')}><X size={16} /></button>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="grid justify-items-start gap-2 py-8">
      <p className="font-semibold">{t(title)}</p>
      {children}
    </div>
  );
}

const motionQuery = '(prefers-reduced-motion: reduce)';
/** True when the visitor asked for less motion. Server render assumes motion; the client corrects on mount. */
export function useReducedMotion() {
  return useSyncExternalStore(
    cb => { const m = matchMedia(motionQuery); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => matchMedia(motionQuery).matches,
    () => false,
  );
}

/** Counts up to `value` once (and between later values); shows the value at once under reduced motion. */
export function CountUp({ value, format = String }: { value: number; format?: (n: number) => string }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (still) { from.current = value; setShown(value); return; }
    const start = from.current, t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      setShown(Math.round(start + (value - start) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, still]);
  return <span className="num">{format(shown)}</span>;
}

export const initials = (name: string) => name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
