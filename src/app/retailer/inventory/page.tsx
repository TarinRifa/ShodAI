'use client';

import { useLanguage } from '@/components/language';

import { useRef, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { RecordSale } from '@/components/record-sale';
import { Dialog, Empty, PageHead, Tile } from '@/components/ui';
import { atRisk, daysBetween, formatDate, money } from '@/lib/logic';
import { DEMO_TODAY, planning } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Category } from '@/lib/types';

const categories: Category[] = ['Staples', 'Dairy & eggs', 'Bakery & snacks', 'Vegetables', 'Fruit', 'Drinks'];

export default function Inventory() {
  const { t, language } = useLanguage();
  const { products, batches, stockOf, addProduct, addStock, notify } = useDemo();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<Category | 'All'>('All');
  const [sale, setSale] = useState(false);
  const [adding, setAdding] = useState(false);
  const [photo, setPhoto] = useState<string>();
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const photoSelection = useRef(0);
  const photoInput = useRef<HTMLInputElement>(null);

  function clearPhoto() {
    photoSelection.current++;
    setPhoto(undefined);
    setReadingPhoto(false);
    setPhotoError('');
    if (photoInput.current) photoInput.current.value = '';
  }

  async function choosePhoto(file?: File) {
    if (!file) return;
    const selection = ++photoSelection.current;
    setPhoto(undefined);
    setPhotoError('');
    setReadingPhoto(true);
    const url = URL.createObjectURL(file);
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error();
      const image = new Image();
      image.src = url;
      await image.decode();
      if (selection !== photoSelection.current) return;
      const scale = Math.min(1, 800 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error();
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      setPhoto(canvas.toDataURL('image/webp', 0.85));
    } catch {
      if (selection === photoSelection.current) {
        clearPhoto();
        setPhotoError('Could not open this photo. Choose a JPG, PNG or WebP, or continue without a photo.');
      }
    } finally {
      URL.revokeObjectURL(url);
      if (selection === photoSelection.current) setReadingPhoto(false);
    }
  }
  const [receiving, setReceiving] = useState(false);
  const [stockProduct, setStockProduct] = useState('');
  const [batchesOf, setBatchesOf] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const rows = products.filter(p => (cat === 'All' || p.category === cat) && (!q || p.name.toLowerCase().includes(q) || p.nameBn.includes(query.trim())));
  const lowLine = (id: string) => { const pl = planning.find(x => x.productId === id); return pl ? pl.safetyStock + pl.forecast.slice(0, pl.leadTimeDays).reduce((a, b) => a + b, 0) : 5; };

  function exportCsv() {
    const lines = ['Product,Pack,Category,Batch,Quantity,Cost (BDT),Price (BDT),Expires'];
    for (const b of batches) { const p = products.find(x => x.id === b.productId)!; lines.push([p.name, p.pack, p.category, b.id, b.qty, b.costPrice, b.price, b.expiresOn].join(',')); }
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'shodai-inventory.csv'; a.click(); URL.revokeObjectURL(url);
    notify('Inventory exported as CSV.');
  }

  const shown = products.find(p => p.id === batchesOf);

  return (
    <>
      <PageHead title={t("Inventory")} sub={t("Stock by product and by batch, because one product can hold several expiry dates.")}>
        <button type="button" className="btn" onClick={exportCsv}><Download size={16} aria-hidden="true" /> {t("Export CSV")}</button>
        <button type="button" className="btn" onClick={() => setAdding(true)}><Plus size={16} aria-hidden="true" /> {t("Add product")}</button>
        <button type="button" className="btn" onClick={() => setReceiving(true)}>{t("Add stock")}</button>
        <button type="button" className="btn btn--primary" onClick={() => setSale(true)}>{t("Record a sale")}</button>
      </PageHead>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input className="input max-w-xs" type="search" aria-label={t("Search products")} placeholder={t("Search in English or বাংলা")} value={query} onChange={e => setQuery(e.target.value)} />
        <div className="tabs" role="group" aria-label={t("Category")}>
          {(['All', ...categories] as const).map(c => <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{t(c)}</button>)}
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty title={t("No product matches that search.")}><button type="button" className="btn" onClick={() => { setQuery(''); setCat('All'); }}>{t("Clear filters")}</button></Empty>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{t("Product")}</th><th>{t("Category")}</th><th className="r">{t("In stock")}</th><th>{t("Nearest expiry")}</th><th className="r">{t("Price")}</th><th>{t("Status")}</th><th><span className="visually-hidden">{t("Batches")}</span></th></tr></thead>
            <tbody>
              {rows.map(p => {
                const bs = batches.filter(b => b.productId === p.id).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
                const stock = stockOf(p.id);
                const risky = bs.some(b => atRisk(b) > 0);
                const low = stock < lowLine(p.id);
                return (
                  <tr key={p.id}>
                    <td><div className="flex items-center gap-3"><Tile product={p} small /><div><p className="font-semibold">{t(p.name)}</p><p className="muted text-xs">{p.pack}</p></div></div></td>
                    <td>{t(p.category)}</td>
                    <td className="r font-semibold">{stock} <span className="muted font-normal">{t(p.unit)}{language === 'en' && 's'}</span></td>
                    <td>{bs[0] ? `${formatDate(bs[0].expiresOn)} (${daysBetween(DEMO_TODAY, bs[0].expiresOn)} days)` : '—'}</td>
                    <td className="r">{bs[0] ? money(bs[0].price) : '—'}</td>
                    <td><div className="flex flex-wrap gap-1">
                      {stock === 0 ? <span className="tag">{t("Out of stock")}</span> : <>
                        {low && <span className="tag">{t("Low")}</span>}
                        {risky && <span className="tag tone-accent">{t("Expiry risk")}</span>}
                        {!low && !risky && <span className="tag">{t("OK")}</span>}
                      </>}
                    </div></td>
                    <td><button type="button" className="btn btn--quiet" onClick={() => setBatchesOf(p.id)}>{bs.length} {t('batch')}{language === 'en' && bs.length !== 1 ? 'es' : ''}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <RecordSale open={sale} onClose={() => setSale(false)} />

      <Dialog open={receiving} onClose={() => setReceiving(false)} title={t("Add received stock")}>
        <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          const form = e.currentTarget;
          const fields = new FormData(form);
          const saved = addStock(stockProduct, {
            qty: Number(fields.get('qty')),
            costPrice: Number(fields.get('cost')),
            price: Number(fields.get('price')),
            expiresOn: String(fields.get('expires')),
          });
          if (!saved) { notify('Check the batch details and try again.'); return; }
          form.reset();
          setStockProduct('');
          setReceiving(false);
          notify('Received batch added to inventory.');
        }}>
          <p className="note">{t("Use this when goods arrive at your shop.")}</p>
          <label className="field">{t("Product")}
            <select className="input" required value={stockProduct} onChange={e => setStockProduct(e.target.value)}>
              <option value="">{t("Choose an existing product")}</option>
              {products.map(p => <option key={p.id} value={p.id}>{t(p.name)} ({p.pack})</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="field">{t("Quantity")} {stockProduct && `(${t(products.find(p => p.id === stockProduct)?.unit ?? '')})`}<input className="input" name="qty" type="number" min={1} max={100000} required /></label>
            <label className="field">{t("Expiry date")}<input className="input" name="expires" type="date" min={DEMO_TODAY} required /></label>
            <label className="field">{t("Cost per unit (BDT)")}<input className="input" name="cost" type="number" min={1} max={100000} required /></label>
            <label className="field">{t("Selling price per unit (BDT)")}<input className="input" name="price" type="number" min={1} max={100000} required /></label>
          </div>
          <button type="submit" className="btn btn--primary justify-self-start">{t("Add batch")}</button>
        </form>
      </Dialog>

      <Dialog open={!!shown} onClose={() => setBatchesOf(null)} title={shown ? `${shown.name} batches` : 'Batches'}>
        {shown && <div className="table-wrap"><table className="table">
          <thead><tr><th>{t("Received")}</th><th>{t("Expires")}</th><th className="r">{t("Qty")}</th><th className="r">{t("Cost")}</th><th className="r">{t("At risk")}</th></tr></thead>
          <tbody>{batches.filter(b => b.productId === shown.id).map(b => (
            <tr key={b.id}><td>{formatDate(b.receivedOn)}</td><td>{formatDate(b.expiresOn)}</td><td className="r">{b.qty}</td><td className="r">{money(b.costPrice)}</td><td className="r font-semibold">{atRisk(b)}</td></tr>
          ))}</tbody>
        </table></div>}
        <p className="note">{t("Sales take the earliest-expiring batch first.")}</p>
      </Dialog>

      <Dialog open={adding} onClose={() => { clearPhoto(); setAdding(false); }} title={t("Add a product")}>
        <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (readingPhoto) return;
          addProduct({ photo, name: String(f.get('name')).trim(), category: f.get('category') as Category, pack: String(f.get('pack')).trim(), unit: String(f.get('unit')), qty: Number(f.get('qty')), costPrice: Number(f.get('cost')), price: Number(f.get('price')), expiresOn: String(f.get('expires')) });
          clearPhoto();
          setAdding(false);
          notify('Product added to inventory.');
        }}>
          <label className="field">{t("Product name")}<input className="input" name="name" required maxLength={60} placeholder="Red lentils" /></label>
          <div className="grid gap-2">
            <label className="field">{t("Product photo (optional)")}
              <input ref={photoInput} className="input" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void choosePhoto(e.target.files?.[0])} />
            </label>
            {readingPhoto && <p role="status" className="note">{t("Preparing preview…")}</p>}
            {photoError && <p role="alert" className="error-text">{t(photoError)}</p>}
            {photo && <div className="flex items-center gap-3">
              <img src={photo} alt="Selected product photo" width={72} height={72} className="size-18 rounded object-contain" />
              <button type="button" className="btn btn--quiet" onClick={clearPhoto}>{t("Remove photo")}</button>
            </div>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="field">{t("Category")}<select className="input" name="category">{categories.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label>
            <label className="field">{t("Pack size")}<input className="input" name="pack" required maxLength={20} placeholder="1 kg" /></label>
            <label className="field">{t("Counted as")}<select className="input" name="unit">{['pack', 'kg', 'bottle', 'can', 'dozen', 'bag'].map(u => <option key={u} value={u}>{t(u)}</option>)}</select></label>
            <label className="field">{t("Quantity")}<input className="input" name="qty" type="number" inputMode="numeric" min={1} max={100000} required placeholder="20" /></label>
            <label className="field">{t("Cost price (৳)")}<input className="input" name="cost" type="number" inputMode="numeric" min={1} max={100000} required placeholder="110" /></label>
            <label className="field">{t("Selling price (৳)")}<input className="input" name="price" type="number" inputMode="numeric" min={1} max={100000} required placeholder="130" /></label>
          </div>
          <label className="field">{t("Batch expiry date")}<input className="input" name="expires" type="date" min={DEMO_TODAY} required /></label>
          <button type="submit" disabled={readingPhoto} className="btn btn--primary justify-self-start">{t("Add to inventory")}</button>
        </form>
      </Dialog>
    </>
  );
}
