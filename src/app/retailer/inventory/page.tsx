'use client';

import { useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { RecordSale } from '@/components/record-sale';
import { Dialog, Empty, PageHead, Tile } from '@/components/ui';
import { atRisk, daysBetween, formatDate, money } from '@/lib/logic';
import { DEMO_TODAY, planning } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import type { Category } from '@/lib/types';

const categories: Category[] = ['Staples', 'Dairy & eggs', 'Bakery & snacks', 'Vegetables', 'Fruit', 'Drinks'];

export default function Inventory() {
  const { products, batches, stockOf, addProduct, notify } = useDemo();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<Category | 'All'>('All');
  const [sale, setSale] = useState(false);
  const [adding, setAdding] = useState(false);
  const [batchesOf, setBatchesOf] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const rows = products.filter(p => (cat === 'All' || p.category === cat) && (!q || p.name.toLowerCase().includes(q) || p.nameBn.includes(query.trim())));
  const lowLine = (id: string) => { const pl = planning.find(x => x.productId === id); return pl ? pl.safetyStock + pl.forecast.slice(0, pl.leadTimeDays).reduce((a, b) => a + b, 0) : 5; };

  function exportCsv() {
    const lines = ['Product,Pack,Category,Batch,Quantity,Cost (BDT),Price (BDT),Expires'];
    for (const b of batches) { const p = products.find(x => x.id === b.productId)!; lines.push([p.name, p.pack, p.category, b.id, b.qty, b.costPrice, b.price, b.expiresOn].join(',')); }
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'retail360-sample-inventory.csv'; a.click(); URL.revokeObjectURL(url);
    notify('Sample inventory exported as CSV.');
  }

  const shown = products.find(p => p.id === batchesOf);

  return (
    <>
      <PageHead title="Inventory" sub="Stock by product and by batch, because one product can hold several expiry dates.">
        <button type="button" className="btn" onClick={exportCsv}><Download size={16} aria-hidden="true" /> Export CSV</button>
        <button type="button" className="btn" onClick={() => setAdding(true)}><Plus size={16} aria-hidden="true" /> Add product</button>
        <button type="button" className="btn btn--primary" onClick={() => setSale(true)}>Record a sale</button>
      </PageHead>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input className="input max-w-xs" type="search" aria-label="Search products" placeholder="Search in English or বাংলা" value={query} onChange={e => setQuery(e.target.value)} />
        <div className="tabs" role="group" aria-label="Category">
          {(['All', ...categories] as const).map(c => <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty title="No product matches that search."><button type="button" className="btn" onClick={() => { setQuery(''); setCat('All'); }}>Clear filters</button></Empty>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th>Category</th><th className="r">In stock</th><th>Nearest expiry</th><th className="r">Price</th><th>Status</th><th><span className="visually-hidden">Batches</span></th></tr></thead>
            <tbody>
              {rows.map(p => {
                const bs = batches.filter(b => b.productId === p.id).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
                const stock = stockOf(p.id);
                const risky = bs.some(b => atRisk(b) > 0);
                const low = stock < lowLine(p.id);
                return (
                  <tr key={p.id}>
                    <td><div className="flex items-center gap-3"><Tile product={p} small /><div><p className="font-bold">{p.name}</p><p className="muted text-xs">{p.pack}</p></div></div></td>
                    <td>{p.category}</td>
                    <td className="r font-bold">{stock} <span className="muted font-normal">{p.unit}s</span></td>
                    <td>{bs[0] ? `${formatDate(bs[0].expiresOn)} (${daysBetween(DEMO_TODAY, bs[0].expiresOn)} days)` : '—'}</td>
                    <td className="r">{bs[0] ? money(bs[0].price) : '—'}</td>
                    <td><div className="flex flex-wrap gap-1">
                      {stock === 0 ? <span className="tag">Out of stock</span> : <>
                        {low && <span className="tag fill-lime">Low</span>}
                        {risky && <span className="tag fill-pink">Expiry risk</span>}
                        {!low && !risky && <span className="tag">OK</span>}
                      </>}
                    </div></td>
                    <td><button type="button" className="btn btn--quiet" onClick={() => setBatchesOf(p.id)}>{bs.length} batch{bs.length === 1 ? '' : 'es'}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <RecordSale open={sale} onClose={() => setSale(false)} />

      <Dialog open={!!shown} onClose={() => setBatchesOf(null)} title={shown ? `${shown.name} batches` : 'Batches'}>
        {shown && <div className="table-wrap"><table className="table">
          <thead><tr><th>Received</th><th>Expires</th><th className="r">Qty</th><th className="r">Cost</th><th className="r">At risk</th></tr></thead>
          <tbody>{batches.filter(b => b.productId === shown.id).map(b => (
            <tr key={b.id}><td>{formatDate(b.receivedOn)}</td><td>{formatDate(b.expiresOn)}</td><td className="r">{b.qty}</td><td className="r">{money(b.costPrice)}</td><td className="r font-bold">{atRisk(b)}</td></tr>
          ))}</tbody>
        </table></div>}
        <p className="demo-note">Sales take the earliest-expiring batch first.</p>
      </Dialog>

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add a product">
        <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          addProduct({ name: String(f.get('name')).trim(), category: f.get('category') as Category, pack: String(f.get('pack')).trim(), unit: String(f.get('unit')), qty: Number(f.get('qty')), costPrice: Number(f.get('cost')), price: Number(f.get('price')), expiresOn: String(f.get('expires')) });
          setAdding(false);
          notify('Product added to this session’s sample inventory.');
        }}>
          <label className="field">Product name<input className="input" name="name" required maxLength={60} placeholder="Red lentils" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="field">Category<select className="input" name="category">{categories.map(c => <option key={c}>{c}</option>)}</select></label>
            <label className="field">Pack size<input className="input" name="pack" required maxLength={20} placeholder="1 kg" /></label>
            <label className="field">Counted as<select className="input" name="unit">{['pack', 'kg', 'bottle', 'can', 'dozen', 'bag'].map(u => <option key={u}>{u}</option>)}</select></label>
            <label className="field">Quantity<input className="input" name="qty" type="number" inputMode="numeric" min={1} max={100000} required placeholder="20" /></label>
            <label className="field">Cost price (৳)<input className="input" name="cost" type="number" inputMode="numeric" min={1} max={100000} required placeholder="110" /></label>
            <label className="field">Selling price (৳)<input className="input" name="price" type="number" inputMode="numeric" min={1} max={100000} required placeholder="130" /></label>
          </div>
          <label className="field">Batch expiry date<input className="input" name="expires" type="date" min={DEMO_TODAY} required /></label>
          <button type="submit" className="btn btn--primary justify-self-start">Add to inventory</button>
        </form>
      </Dialog>
    </>
  );
}
