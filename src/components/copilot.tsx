'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { atRisk, money } from '@/lib/logic';
import { useDemo } from '@/lib/store';

type Msg = { role: 'me' | 'bot'; text: string; tool?: string };

// Scripted replies only. No model is called and nothing leaves the browser.
// Each reply names the backend tool the planned Gemini agent would call (brief §07).
function reply(q: string, bn: boolean, d: ReturnType<typeof useDemo>): Msg {
  const t = q.toLowerCase();
  const name = (id: string) => d.products.find(p => p.id === id)?.name ?? id;
  const risky = d.batches.filter(b => atRisk(b) > 0).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  const owed = d.ledger.reduce((s, a) => s + a.balance, 0);
  if (/stock|restock|reorder|স্টক|কিনব/.test(t)) {
    return bn
      ? { role: 'bot', tool: 'get_inventory, get_demand_forecast', text: `তেল আছে ${d.stockOf('oil')}টি, ডিম ${d.stockOf('eggs')} ডজন। নমুনা পূর্বাভাস অনুযায়ী StockMind-এ পুনরায় অর্ডারের পরিমাণ দেখুন।` }
      : { role: 'bot', tool: 'get_inventory, get_demand_forecast', text: `You have ${d.stockOf('oil')} bottles of soybean oil and ${d.stockOf('eggs')} dozen eggs, both under their safety stock. StockMind shows the reorder quantities and the arithmetic behind them.` };
  }
  if (/expir|waste|rescue|risk|মেয়াদ|নষ্ট/.test(t)) {
    const top = risky.slice(0, 3).map(b => `${name(b.productId)} (${atRisk(b)})`).join(', ');
    return bn
      ? { role: 'bot', tool: 'get_expiry_risks', text: `মেয়াদের আগে বিক্রি না হওয়ার ঝুঁকিতে ${risky.length}টি ব্যাচ। সবচেয়ে জরুরি: দুধ, দই, পাউরুটি। Retail Rescue থেকে ছাড় বা ট্রান্সফার অনুমোদন দিন।` }
      : { role: 'bot', tool: 'get_expiry_risks', text: `${risky.length} batches have units unlikely to sell before expiry. Most urgent: ${top}. Open Retail Rescue to approve a markdown, transfer or return. Nothing is published without your approval.` };
  }
  if (/baki|credit|due|বাকি/.test(t)) {
    return bn
      ? { role: 'bot', tool: 'get_credit_balance', text: `মোট বাকি ${money(owed)}। কামাল হোসেনের ৳৩,৮০০ নির্ধারিত তারিখ পেরিয়েছে। Smart Baki থেকে বাংলায় রিমাইন্ডার দেখে নিন।` }
      : { role: 'bot', tool: 'get_credit_balance', text: `Customers owe ${money(owed)} in total. Kamal Hossain's ${money(3800)} passed its due date on 28 Nov. Smart Baki can preview a Bangla reminder; no score or credit decision is made.` };
  }
  if (/return|supplier|policy|ফেরত/.test(t)) {
    return bn
      ? { role: 'bot', tool: 'search_knowledge_base', text: 'Meadow Dairy-র শর্ত (পৃষ্ঠা ২): সিল করা UHT দুধ ডেলিভারির ৭ দিনের মধ্যে ফেরত দেওয়া যায়, যদি অন্তত ৪৮ ঘণ্টা মেয়াদ বাকি থাকে।' }
      : { role: 'bot', tool: 'search_knowledge_base', text: 'Meadow Dairy trade terms, page 2: sealed UHT milk packs may be returned within 7 days of delivery while 48 hours of shelf life remain. Harvest Line lists no return clause, so canned goods go to transfer or markdown instead.' };
  }
  if (/store|storage|fridge|chill|keep|রাখ/.test(t)) {
    return bn
      ? { role: 'bot', tool: 'search_knowledge_base', text: 'দোকানের নোট (পৃষ্ঠা ৩): দই ও খোলা দুধ ঠান্ডায় রাখুন। আগে মেয়াদ শেষ হবে এমন পণ্য সামনে রাখুন।' }
      : { role: 'bot', tool: 'search_knowledge_base', text: 'Shop storage guide, page 3: keep yogurt and opened milk chilled, and shelve earlier expiry dates in front so the first to expire sells first.' };
  }
  if (/deal|cheap|save|budget|compare|basket|অফার|সাশ্রয়|দাম/.test(t)) {
    return bn
      ? { role: 'bot', tool: 'compare_grocery_prices', text: 'Compare পাতায় একই বাস্কেট চারটি দোকানে মিলিয়ে দেখুন, আর Rescue deals-এ কাছের দোকানের ছাড়। সব দাম নমুনা।' }
      : { role: 'bot', tool: 'compare_grocery_prices', text: 'Compare prices your basket at four nearby shops and the cheapest split across them. Rescue deals lists markdowns and cancelled orders with their expiry dates. All prices are samples.' };
  }
  if (/sale|revenue|profit|বিক্রি/.test(t)) {
    return bn
      ? { role: 'bot', tool: 'get_sales_report', text: 'শুক্রবার ৪ ডিসেম্বর এই সপ্তাহের সবচেয়ে বেশি নমুনা বিক্রি: ৳২২,৩০০।' }
      : { role: 'bot', tool: 'get_sales_report', text: `Friday 4 Dec was the busiest sample day at ${money(22300)}. Today so far: ${money(9650 + d.salesToday)}.` };
  }
  return bn
    ? { role: 'bot', text: 'আমি একটি স্ক্রিপ্টেড ডেমো। স্টক, মেয়াদ, বাকি, সরবরাহকারীর শর্ত বা দাম তুলনা নিয়ে জিজ্ঞেস করুন।' }
    : { role: 'bot', text: 'I am a scripted demo. Ask about stock, expiry, baki, supplier returns, sales or comparing prices.' };
}

export function Copilot() {
  const d = useDemo();
  const { copilotOpen, setCopilotOpen, copilotPrompt, setCopilotPrompt, lang, setLang, account } = d;
  const bn = lang === 'bn';
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const retailer = account?.role === 'retailer';

  function send(text: string) {
    if (!text.trim()) return;
    setMsgs(m => [...m, { role: 'me', text: text.trim() }, reply(text, bn || /[ঀ-৿]/.test(text), d)]);
    setInput('');
  }
  useEffect(() => {
    if (copilotOpen && copilotPrompt) { send(copilotPrompt); setCopilotPrompt(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copilotOpen, copilotPrompt]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [msgs]);

  if (!copilotOpen) {
    return <button type="button" className="btn btn--ink copilot-launch min-h-[48px] shadow-[3px_4px_0_var(--color-accent)]" onClick={() => setCopilotOpen(true)}><Sparkles size={18} aria-hidden="true" /> Ask the copilot</button>;
  }
  const prompts = retailer
    ? bn ? ['কী স্টক কিনব?', 'মেয়াদ শেষ হচ্ছে কী?', 'মোট বাকি কত?'] : ['What should I restock?', 'What is about to expire?', 'Can I return milk?']
    : bn ? ['সস্তায় বাজার কোথায়?', 'আজকের অফার'] : ['Where is my basket cheapest?', 'Any deals nearby?'];

  return (
    <section className="copilot" aria-label="Copilot, scripted demo">
      <header className="flex items-center gap-2 border-b-2 border-dashed border-rule px-4 py-3">
        <Sparkles size={20} aria-hidden="true" />
        <div className="flex-1">
          <p className="font-extrabold leading-tight">Copilot</p>
          <p className="muted text-xs">Scripted replies. No AI runs in this demo.</p>
        </div>
        <button type="button" className="chip" aria-pressed={bn} onClick={() => setLang(bn ? 'en' : 'bn')} lang={bn ? 'en' : 'bn'}>{bn ? 'English' : 'বাংলা'}</button>
        <button type="button" className="icon-btn" aria-label="Close copilot" onClick={() => setCopilotOpen(false)}><X size={18} /></button>
      </header>
      <div className="copilot__log" aria-live="polite">
        {msgs.length === 0 && <p className="bubble bubble--bot" lang={bn ? 'bn' : 'en'}>{bn ? 'স্টক, মেয়াদ, বাকি বা দাম নিয়ে জিজ্ঞেস করুন।' : 'Ask about stock, expiry, baki or prices, in English or Bangla.'}</p>}
        {msgs.map((m, i) => (
          <div key={i} className="contents">
            {m.tool && <p className="tool-call">Would call: {m.tool}</p>}
            <p className={`bubble ${m.role === 'me' ? 'bubble--me' : 'bubble--bot'}`}>{m.text}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 pb-2">
        {prompts.map(p => <button key={p} type="button" className="chip shrink-0" onClick={() => send(p)}>{p}</button>)}
      </div>
      <form className="flex gap-2 border-t-2 border-dashed border-rule p-3" onSubmit={e => { e.preventDefault(); send(input); }}>
        <input className="input" aria-label="Message the copilot" placeholder={bn ? 'প্রশ্ন লিখুন…' : 'Type a question…'} value={input} onChange={e => setInput(e.target.value)} maxLength={300} />
        <button type="submit" className="icon-btn shrink-0" aria-label="Send" disabled={!input.trim()}><Send size={18} /></button>
      </form>
    </section>
  );
}
