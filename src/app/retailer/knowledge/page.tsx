'use client';

import { useLanguage } from '@/components/language';

import { useState, type FormEvent } from 'react';
import { Paperclip, Plus, Trash2 } from 'lucide-react';
import { low } from '@/components/copilot';
import { Dialog, PageHead, ReturnNote } from '@/components/ui';
import { atRisk } from '@/lib/logic';
import { knowledgeDocs } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';
import { categories, type Category } from '@/lib/types';

export default function Knowledge() {
  const { t, language } = useLanguage();
  const bn = language === 'bn';
  const { askCopilot, suppliers, removeSupplier, products, batches, notify } = useDemo();
  const [adding, setAdding] = useState(false);
  const name = (id: string) => { const p = products.find(x => x.id === id); return p ? t(p.name) : id; };

  return (
    <>
      <PageHead title={t("Knowledge hub")} sub={bn ? 'আপনার সরবরাহকারীদের সঙ্গে আপনার নিজের চুক্তির শর্ত। Retail Rescue আর ShodAI 360 শুধু এখানে থাকা শর্ত মেনে ফেরতের পরামর্শ দেয়।' : 'The terms of your own agreements with your suppliers. Retail Rescue and ShodAI 360 suggest a return only when the terms on file here allow it.'} />
      <button type="button" className="btn btn--primary mb-6" onClick={() => setAdding(true)}><Plus size={16} aria-hidden="true" />{bn ? 'সরবরাহকারীর শর্ত যোগ করুন' : 'Add supplier terms'}</button>
      <ul className="m-0 grid list-none gap-6 p-0 md:grid-cols-2">
        {suppliers.map(s => {
          const risky = batches.filter(b => s.products.includes(b.productId) && atRisk(b) > 0).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
          const covered = risky.filter(b => b.productId in s.returnCutoffs);
          const ask = name(covered[0]?.productId ?? risky[0]?.productId ?? s.products[0] ?? '');
          return (
            <li key={s.id} className="panel grid content-start gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="section-title">{s.name}</h2>
                <span className={`tag ${s.returnPolicy ? 'tone-leaf' : ''}`}>{s.returnPolicy ? (bn ? 'ফেরত নেয়' : 'Takes returns') : (bn ? 'ফেরত নেয় না' : 'No returns')}</span>
              </div>
              <blockquote className="quote">{s.returnPolicy ?? (bn ? 'এই সরবরাহকারী বিক্রি না হওয়া পণ্য ফেরত নেয় না।' : 'This supplier does not take unsold stock back.')}</blockquote>
              <p className="muted text-sm">{bn ? `${s.products.length}টি পণ্য সরবরাহ করে` : `Supplies ${s.products.length} ${s.products.length === 1 ? 'product' : 'products'}`}{s.source ? `. ${s.source}.` : '.'}</p>
              {s.attachment && <p className="muted flex items-center gap-1 text-sm"><Paperclip size={14} aria-hidden="true" />{s.attachment}</p>}
              {risky.length > 0 && <div className="grid gap-1">
                <p className="text-sm font-semibold">{bn ? 'ঝুঁকিতে থাকা ব্যাচ' : 'Batches at risk'}</p>
                {risky.slice(0, 3).map(b => <div key={b.id} className="grid text-sm"><span className="font-medium">{name(b.productId)}</span><ReturnNote batch={b} /></div>)}
              </div>}
              <div className="flex flex-wrap gap-2">
                {ask && <button type="button" className="btn" onClick={() => askCopilot(bn ? `${ask} কি ${s.name}-কে ফেরত দেওয়া যাবে?` : `Can I return ${low(ask)} to ${s.name}?`)}>{bn ? 'ShodAI 360-কে জিজ্ঞেস করুন' : `Ask: can I return ${low(ask)}?`}</button>}
                <button type="button" className="btn" onClick={() => { removeSupplier(s.id); notify(bn ? `${s.name}-এর শর্ত মুছে ফেলা হয়েছে।` : `Removed ${s.name}’s terms.`); }}><Trash2 size={14} aria-hidden="true" />{bn ? 'মুছুন' : 'Remove'}</button>
              </div>
            </li>
          );
        })}
        {knowledgeDocs.map(d => (
          <li key={d.id} className="panel grid content-start gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="section-title">{d.title}</h2>
              <span className="tag">{bn ? 'দোকানের নোট' : 'Team notes'}</span>
            </div>
            <blockquote className="quote">{d.excerpt}</blockquote>
            <p className="muted text-sm">{t("Page")} {d.page}</p>
            <button type="button" className="btn justify-self-start" onClick={() => askCopilot(bn ? 'দই আর দুধ কীভাবে রাখব?' : 'How should I store yogurt and milk?')}>{bn ? 'ShodAI 360-কে জিজ্ঞেস করুন' : 'Ask: how should I store yogurt and milk?'}</button>
          </li>
        ))}
      </ul>
      {suppliers.length === 0 && <p className="panel mt-6">{bn ? 'এখনো কোনো সরবরাহকারীর শর্ত নেই। শর্ত যোগ না করা পর্যন্ত ফেরতের পরামর্শ দেওয়া হবে না।' : 'No supplier terms yet. Until you add some, no return is suggested.'}</p>}
      <Dialog open={adding} onClose={() => setAdding(false)} title={bn ? 'সরবরাহকারীর শর্ত যোগ করুন' : 'Add supplier terms'}>
        {adding && <SupplierForm onDone={() => setAdding(false)} />}
      </Dialog>
    </>
  );
}

function SupplierForm({ onDone }: { onDone: () => void }) {
  const { t, language } = useLanguage();
  const bn = language === 'bn';
  const { products, addSupplier, notify } = useDemo();
  const [name, setName] = useState('');
  const [cat, setCat] = useState<Category>(categories[0]);
  const [picked, setPicked] = useState<string[]>([]);
  const [returns, setReturns] = useState(true);
  const [days, setDays] = useState('30');
  const [noLimit, setNoLimit] = useState(false);
  const [replaced, setReplaced] = useState(true);
  const [credit, setCredit] = useState('90');
  const [terms, setTerms] = useState('');
  const [file, setFile] = useState('');
  const [error, setError] = useState('');
  const inCat = products.filter(p => p.category === cat);
  const allIn = inCat.length > 0 && inCat.every(p => picked.includes(p.id));
  const toggle = (id: string) => setPicked(ps => ps.includes(id) ? ps.filter(x => x !== id) : [...ps, id]);

  function save(e: FormEvent) {
    e.preventDefault();
    const d = Number(days), c = Number(credit);
    if (returns && !noLimit && !(Number.isInteger(d) && d >= 0 && d <= 365)) { setError(bn ? 'দিনের সংখ্যা ০ থেকে ৩৬৫-এর মধ্যে দিন।' : 'Enter the days as a whole number from 0 to 365.'); return; }
    if (returns && !replaced && !(Number.isInteger(c) && c >= 1 && c <= 100)) { setError(bn ? 'ক্রেডিট ১ থেকে ১০০%-এর মধ্যে দিন।' : 'Enter the credit as 1 to 100% of cost.'); return; }
    const cutoff = noLimit ? null : d;
    const settle = replaced ? 'replaced with fresh stock' : `against a credit note for ${c}% of cost`;
    const problem = addSupplier({
      name, products: picked,
      returnPolicy: !returns ? null : terms.trim() || (noLimit ? `Unsold stock is taken back on the next delivery, ${settle}.` : `Unopened stock may be returned while at least ${d} ${d === 1 ? 'day' : 'days'} of shelf life remain, ${settle}.`),
      returnCutoffs: returns ? Object.fromEntries(picked.map(p => [p, cutoff])) : {},
      returnCredit: !returns ? 0 : replaced ? 1 : c / 100,
      source: file ? undefined : bn ? 'আপনার লেখা শর্ত' : 'Entered by you',
      attachment: file || undefined,
    });
    if (problem) { setError(t(problem)); return; }
    notify(bn ? `${name.trim()}-এর শর্ত যোগ হয়েছে।` : `Added ${name.trim()}’s terms.`);
    onDone();
  }

  return (
    <form className="grid gap-4" onSubmit={save} noValidate>
      <label className="field">{bn ? 'সরবরাহকারীর নাম' : 'Supplier name'}<input className="input" required maxLength={60} value={name} onChange={e => { setName(e.target.value); setError(''); }} /></label>
      <fieldset className="field m-0 border-0 p-0">
        <legend className="mb-2">{bn ? `কী সরবরাহ করে (${picked.length}টি বাছাই)` : `What they supply (${picked.length} chosen)`}</legend>
        <div className="flex flex-wrap gap-2">
          <select className="input w-auto" aria-label={t("Category")} value={cat} onChange={e => setCat(e.target.value as Category)}>
            {categories.map(c => <option key={c} value={c}>{t(c)}</option>)}
          </select>
          <button type="button" className="chip" aria-pressed={allIn} onClick={() => setPicked(ps => allIn ? ps.filter(id => !inCat.some(p => p.id === id)) : [...new Set([...ps, ...inCat.map(p => p.id)])])}>{bn ? 'এই বিভাগের সব' : 'All in this category'}</button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {inCat.map(p => <button key={p.id} type="button" className="chip" aria-pressed={picked.includes(p.id)} onClick={() => { toggle(p.id); setError(''); }}>{t(p.name)}</button>)}
        </div>
      </fieldset>
      <fieldset className="field m-0 border-0 p-0">
        <legend className="mb-2">{bn ? 'বিক্রি না হওয়া পণ্য ফেরত নেয়?' : 'Do they take unsold stock back?'}</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="chip" aria-pressed={returns} onClick={() => setReturns(true)}>{bn ? 'হ্যাঁ' : 'Yes'}</button>
          <button type="button" className="chip" aria-pressed={!returns} onClick={() => setReturns(false)}>{bn ? 'না' : 'No'}</button>
        </div>
      </fieldset>
      {returns && <>
        <div className="form-grid">
          <label className="field">{bn ? 'মেয়াদের অন্তত কত দিন বাকি থাকতে' : 'Days of shelf life that must be left'}
            <input className="input" type="number" inputMode="numeric" min={0} max={365} step={1} disabled={noLimit} value={noLimit ? '' : days} onChange={e => { setDays(e.target.value); setError(''); }} />
          </label>
          <button type="button" className="chip self-end" aria-pressed={noLimit} onClick={() => setNoLimit(v => !v)}>{bn ? 'সীমা নেই, পরের ডেলিভারিতে নেয়' : 'No limit, taken on the next delivery'}</button>
        </div>
        <fieldset className="field m-0 border-0 p-0">
          <legend className="mb-2">{bn ? 'বদলে কী দেয়' : 'What you get back'}</legend>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="chip" aria-pressed={replaced} onClick={() => setReplaced(true)}>{bn ? 'নতুন পণ্য' : 'Fresh stock'}</button>
            <button type="button" className="chip" aria-pressed={!replaced} onClick={() => setReplaced(false)}>{bn ? 'ক্রেডিট নোট' : 'Credit note'}</button>
            {!replaced && <label className="flex items-center gap-2">
              <input className="input w-24" type="number" inputMode="numeric" min={1} max={100} step={1} aria-label={bn ? 'খরচের শতাংশ' : 'Percent of cost'} value={credit} onChange={e => { setCredit(e.target.value); setError(''); }} />{bn ? 'খরচের %' : '% of cost'}
            </label>}
          </div>
        </fieldset>
        <label className="field">{bn ? 'চুক্তির ভাষায় শর্ত (ঐচ্ছিক)' : 'The terms in the agreement’s words (optional)'}<textarea className="input" rows={3} maxLength={400} value={terms} onChange={e => setTerms(e.target.value)} /></label>
      </>}
      <label className="field">{bn ? 'চুক্তির ছবি বা PDF (ঐচ্ছিক)' : 'Photo or PDF of the agreement (optional)'}
        <input className="input" type="file" accept="image/*,application/pdf" onChange={e => setFile(e.target.files?.[0]?.name ?? '')} />
        <small>{bn ? 'শুধু ফাইলের নাম এই ব্রাউজারে রাখা হয়।' : 'Only the file name is kept, in this browser.'}</small>
      </label>
      <p className="min-h-[1lh]" role="alert">{error && <span className="error-text">{error}</span>}</p>
      <button type="submit" className="btn btn--primary justify-self-start">{bn ? 'শর্ত সংরক্ষণ করুন' : 'Save terms'}</button>
    </form>
  );
}
