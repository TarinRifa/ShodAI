'use client';

import { useLanguage } from '@/components/language';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CheckCheck, X } from 'lucide-react';
import Image from 'next/image';
import { useDemo } from '@/lib/store';
import type { Category, Product } from '@/lib/types';

/** Native <dialog>: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dialog-title" onClose={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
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
  Staples: 'tone-paper', 'Dairy & eggs': 'tone-white', 'Bakery & snacks': 'tone-paper', Vegetables: 'tone-leaf', Fruit: 'tone-leaf', Drinks: 'tone-dark',
};

const picturedProducts = new Set([
  'rice', 'dal', 'oil', 'condensed', 'milk', 'doi', 'eggs', 'bread',
  'biscuit', 'tomato', 'potato', 'chili', 'onion', 'banana', 'tea', 'juice',
]);

export function Tile({ product, small, fill, children }: { product: Product; small?: boolean; fill?: string; children?: React.ReactNode }) {
  const label = product.nameBn || product.name.slice(0, 2).toUpperCase();
  const photo = product.photo ?? (picturedProducts.has(product.id) ? `/photos/products/${product.id}.webp` : undefined);
  return (
    <div className={`tile ${small ? "tile--sm" : ""} ${fill ?? tone[product.category]}`} aria-hidden="true">
      {photo ? <>
        <Image src={photo} alt="" fill sizes={small ? '44px' : '310px'} className="object-contain bg-[#f3eade]" />
        {!small && <span className="relative w-fit rounded bg-white/95 px-2 py-1 text-xs font-semibold text-black">{label} · {product.pack}</span>}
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
