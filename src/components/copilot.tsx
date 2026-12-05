'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { atRisk, compareBasket, discountedPrice, formatDate, money, reorderPlan, returnBy } from '@/lib/logic';
import type { RescueDeal } from '@/lib/types';
import { DEMO_TODAY, OWN_SHOP_ID, otherDeals, planning, requestsNearShop, salesByDay, shopPrices, shops } from '@/lib/mock-data';
import { useDemo } from '@/lib/store';

type Msg = { role: 'me' | 'bot'; text: string; tool?: string };
type Demo = ReturnType<typeof useDemo>;
const bot = (text: string, tool?: string): Msg => ({ role: 'bot', text, tool });

// Scripted replies only. No model is called and nothing leaves the browser.
// Each reply names the backend tool the planned Gemini agent would call (brief §07).
function reply(q: string, bn: boolean, d: Demo): Msg {
  const t = q.toLowerCase();
  const retailer = d.account?.role === 'retailer';
  const name = (id: string) => { const p = d.products.find(x => x.id === id); return p ? (bn ? p.nameBn || p.name : p.name) : id; };
  const shopName = (id: string) => shops.find(s => s.id === id)?.name ?? id;
  const has = (re: RegExp) => re.test(t);

  if (has(/^\s*(hi|hello|hey|salam|assalamu|good (morning|afternoon|evening))\b|হ্যালো|আসসালাম|সালাম/)) {
    const who = d.account?.name.split(' ')[0] ?? '';
    return bot(retailer
      ? bn ? `আসসালামু আলাইকুম${who ? `, ${who}` : ''}। আজ ${d.batches.filter(b => atRisk(b) > 0).length}টি ব্যাচ ঝুঁকিতে আর মোট বাকি ${money(d.ledger.reduce((n, a) => n + a.balance, 0))}। কোনটা দিয়ে শুরু করবেন?` : `Hello${who ? ` ${who}` : ''}. Today ${d.batches.filter(b => atRisk(b) > 0).length} batches are at risk and customers owe ${money(d.ledger.reduce((n, a) => n + a.balance, 0))}. Where would you like to start?`
      : bn ? `আসসালামু আলাইকুম${who ? `, ${who}` : ''}। দাম মেলানো, কাছের অফার বা দোকান খুঁজতে সাহায্য করতে পারি।` : `Hello${who ? ` ${who}` : ''}. I can compare prices, find rescue deals and point you to shops nearby.`);
  }
  if (has(/thank|thanks|ধন্যবাদ/)) return bot(bn ? 'আপনাকেও ধন্যবাদ। আর কিছু লাগলে জিজ্ঞেস করুন।' : 'You’re welcome. Ask whenever you need anything else.');
  if (has(/what can you|help me|^help|who are you|কী করতে পার|সাহায্য/)) {
    return bot(retailer
      ? bn ? 'আমি ShodAI 360। আপনার দোকানের তথ্য থেকে উত্তর দিই: স্টক ও পুনরায় অর্ডার, মেয়াদ শেষের ঝুঁকি, সরবরাহকারীকে ফেরত, FreshDeal অফার, কাছের দোকানের অনুরোধ, বাকি আর বিক্রি। কোনো কিছু প্রকাশ বা পাঠানোর আগে আপনার অনুমোদন লাগে।' : 'I’m ShodAI 360. I answer from your shop’s own records: stock and reorders, expiry risk, supplier returns, FreshDeal offers, requests from nearby shops, baki and sales. Nothing is published or sent without your approval.'
      : bn ? 'আমি ShodAI 360। বাস্কেটের দাম মেলানো, কাছের ছাড়, কাছের দোকান আর প্যাকেট আসল কি না যাচাইয়ে সাহায্য করি।' : 'I’m ShodAI 360. I help you compare basket prices, find rescue deals, see shops nearby and check whether a pack looks genuine.');
  }

  if (retailer) {
    if (has(/add|enter|upload|যোগ/) && has(/supplier|terms|agreement|শর্ত/)) return bot(bn ? 'Knowledge hub-এ “সরবরাহকারীর শর্ত যোগ করুন” চাপুন। নাম, কী সরবরাহ করে, ফেরত নেয় কি না, মেয়াদের কত দিন আগে, আর নতুন পণ্য না ক্রেডিট নোট দেয় লিখুন। চাইলে চুক্তির ছবি বা PDF দিন।' : 'Open the Knowledge hub and choose Add supplier terms. Enter the supplier, what they deliver, whether they take stock back, how many days before expiry, and whether you get fresh stock or a credit note. You can attach a photo or PDF of the agreement.', 'open_knowledge_hub');
    if (has(/stockbridge|nearby shop|transfer|request|neighbou?r|পাশের দোকান|অনুরোধ|ট্রান্সফার/)) return requestsReply();
    if (has(/restock|reorder|order|low stock|run(ning)? out|stock|কিনব|স্টক|অর্ডার/)) {
      const low = planning.map(pl => ({ pl, have: d.stockOf(pl.productId), order: reorderPlan(pl, d.stockOf(pl.productId)).order }))
        .filter(x => x.order > 0).sort((x, y) => y.order - x.order);
      if (!low.length) return bot(bn ? 'সব পণ্যের মজুত আপাতত যথেষ্ট। StockMind-এ পূর্বাভাস দেখুন।' : 'Everything StockMind tracks has enough stock for now.', 'get_inventory, get_demand_forecast');
      const list = low.slice(0, 3).map(x => bn ? `${name(x.pl.productId)} (আছে ${x.have}, অর্ডার ${x.order})` : `${name(x.pl.productId)} (${x.have} left, order ${x.order})`).join(bn ? ', ' : '; ');
      return bot(bn ? `${low.length}টি পণ্য আবার অর্ডার করা দরকার: ${list}। হিসাব আর পরিমাণ StockMind-এ।` : `${low.length} products need reordering: ${list}. StockMind shows the forecast behind each one and can add them to your purchase list.`, 'get_inventory, get_demand_forecast');
    }
    if (has(/return|take back|unsold|supplier|policy|ফেরত/)) return returnReply(t, bn, d);
    if (has(/freshdeal|offer|markdown|discount|ছাড়|অফার/)) {
      const live = Object.entries(d.offers).filter(([, o]) => o.published);
      const drafts = Object.entries(d.offers).filter(([, o]) => o.draft && !o.published).length;
      const list = live.map(([id, o]) => { const b = d.batches.find(x => x.id === id); return b ? `${name(b.productId)} ${o.published}%` : ''; }).filter(Boolean).join(', ');
      return bot(bn ? `${live.length}টি FreshDeal অফার চালু আছে${list ? `: ${list}` : ''}। খসড়া ${drafts}টি, অনুমোদনের অপেক্ষায়।` : `${live.length} FreshDeal ${live.length === 1 ? 'offer is' : 'offers are'} live${list ? `: ${list}` : ''}. ${drafts} ${drafts === 1 ? 'draft waits' : 'drafts wait'} for your approval.`, 'get_offers');
    }
    function requestsReply() {
      const reqs = requestsNearShop(d.account);
      const list = reqs.slice(0, 3).map(r => bn ? `${shopName(r.shopId)}: ${name(r.productId)} ${r.quantity}টি` : `${shopName(r.shopId)} wants ${r.quantity} ${low(name(r.productId))}`).join(bn ? ', ' : '; ');
      return bot(bn ? `কাছের দোকান থেকে ${reqs.length}টি অনুরোধ আছে। ${list}। StockBridge-এ দেখে গ্রহণ বা বাতিল করুন।` : `${reqs.length} requests from nearby shops. ${list}. Review them in StockBridge; you accept or decline each one.`, 'get_stock_requests');
    }
    if (has(/expir|waste|rescue|risk|spoil|মেয়াদ|নষ্ট/)) {
      const risky = d.batches.filter(b => atRisk(b) > 0).sort((x, y) => x.expiresOn.localeCompare(y.expiresOn));
      const top = risky.slice(0, 3).map(b => `${name(b.productId)} (${atRisk(b)}, ${formatDate(b.expiresOn)})`).join(', ');
      return bot(bn ? `মেয়াদের আগে বিক্রি না হওয়ার ঝুঁকিতে ${risky.length}টি ব্যাচ। সবচেয়ে জরুরি: ${top}। Retail Rescue থেকে ছাড়, ট্রান্সফার বা ফেরতের পরিকল্পনা অনুমোদন দিন।` : `${risky.length} batches have units unlikely to sell before expiry. Most urgent: ${top}. Open Retail Rescue to approve a markdown, transfer or return. Nothing is published without your approval.`, 'get_expiry_risks');
    }
    if (has(/baki|credit|due|owe|khata|বাকি|খাতা/)) {
      const owed = d.ledger.reduce((n, a) => n + a.balance, 0);
      const late = d.ledger.filter(a => a.balance > 0 && a.due !== '—' && a.due < DEMO_TODAY).sort((x, y) => x.due.localeCompare(y.due))[0];
      return bot(bn
        ? `মোট বাকি ${money(owed)}।${late ? ` ${late.name}-এর ${money(late.balance)} ${formatDate(late.due)} তারিখ পেরিয়েছে।` : ' কারও তারিখ পেরোয়নি।'} Smart Baki থেকে বাংলায় রিমাইন্ডার দেখে নিন।`
        : `Customers owe ${money(owed)} in total.${late ? ` ${late.name}'s ${money(late.balance)} passed its due date on ${formatDate(late.due)}.` : ' Nobody is past their due date.'} Smart Baki can preview a Bangla reminder; no score or credit decision is made.`, 'get_credit_balance');
    }
    if (has(/store|storage|fridge|chill|keep|রাখ/)) return bot(bn ? 'দোকানের নোট (পৃষ্ঠা ৩): দই ও খোলা দুধ ঠান্ডায় রাখুন। আগে মেয়াদ শেষ হবে এমন পণ্য সামনে রাখুন।' : 'Shop storage guide, page 3: keep yogurt and opened milk chilled, and shelve earlier expiry dates in front so the first to expire sells first.', 'search_knowledge_base');
    if (has(/sale|sold|revenue|earn|income|বিক্রি|আয়/)) {
      const best = salesByDay.reduce((x, y) => y.amount > x.amount ? y : x);
      const week = salesByDay.reduce((n, x) => n + x.amount, 0) + d.salesToday;
      return bot(bn ? `আজ এ পর্যন্ত বিক্রি ${money(9650 + d.salesToday)}। গত ৭ দিনে মোট ${money(week)}, সবচেয়ে বেশি ${best.date}: ${money(best.amount)}।` : `Today so far: ${money(9650 + d.salesToday)}. The last 7 days add up to ${money(week)}, with ${best.day} ${best.date} the busiest at ${money(best.amount)}.`, 'get_sales_report');
    }
  }

  // Shopper topics; a shop owner can ask them too.
  const deals = liveDeals(d);
  const dealText = (x: RescueDeal) => bn ? `${shopName(x.shopId)}-এ ${name(x.productId)} ${money(x.price)} (আগে ${money(x.regular)}, মেয়াদ ${formatDate(x.expiresOn)})` : `${low(name(x.productId))} at ${shopName(x.shopId)}, ${money(x.price)} instead of ${money(x.regular)}, expires ${formatDate(x.expiresOn)}`;
  if (has(/(what|show).*(in )?my (basket|cart)|basket items|বাস্কেটে কী|ঝুড়িতে কী/)) {
    const lines = Object.entries(d.cart).map(([id, q]) => `${name(id)} ×${q}`).concat(d.dealLines.map(l => `${name(l.productId)} ×${l.qty} (${bn ? 'ছাড়' : 'deal'})`));
    return bot(lines.length
      ? bn ? `আপনার বাস্কেটে: ${lines.join(', ')}। Compare পাতায় কোন দোকানে সবচেয়ে সস্তা দেখুন।` : `Your basket has ${lines.join(', ')}. Compare shows which shop is cheapest for it.`
      : bn ? 'বাস্কেট এখনো খালি। Discover থেকে পণ্য বা Rescue deals থেকে ছাড় যোগ করুন।' : 'Your basket is empty. Add groceries from Discover or a deal from Rescue deals.', 'get_basket');
  }
  if (has(/basket|compare|বাস্কেট|মিলিয়ে/)) return basketReply();
  const product = has(/cheap|price|cost|buy|where|how much|দাম|সস্তা|কোথায়|কত/) ? findProduct(t, d) : undefined;
  if (product) {
    const quotes = Object.entries(shopPrices[product.id] ?? {}).filter((e): e is [string, number] => e[1] != null).sort((x, y) => x[1] - y[1]);
    const deal = deals.find(x => x.productId === product.id);
    const on = deal ? (bn ? ` ছাড়ও আছে: ${dealText(deal)}।` : ` There is also a rescue deal: ${dealText(deal)}.`) : '';
    if (!quotes.length) return bot((bn ? `কাছের কোনো দোকানে ${name(product.id)}-এর দাম পাওয়া যায়নি।` : `No nearby shop lists a price for ${low(name(product.id))}.`) + on, 'compare_grocery_prices');
    const [best, bestPrice] = quotes[0], [, top] = quotes[quotes.length - 1];
    return bot((bn ? `${name(product.id)} (${product.pack}) সবচেয়ে সস্তা ${shopName(best)}-এ: ${money(bestPrice)}। ${quotes.length}টি দোকানে দাম ${money(bestPrice)} থেকে ${money(top)}।` : `${name(product.id)} (${product.pack}) is cheapest at ${shopName(best)}, ${money(bestPrice)}. Across ${quotes.length} shops it runs ${money(bestPrice)} to ${money(top)}.`) + on, 'compare_grocery_prices');
  }
  if (has(/cheap|budget|save money|সস্তা|সাশ্রয়/)) return basketReply();
  if (has(/pick ?up|collect|reserve|how.*(buy|get|claim).*deal|কীভাবে নেব|সংগ্রহ/)) return bot(bn ? 'Rescue deals পাতায় ছাড়ের ওপর “একটি বুক করুন” চাপুন, তারপর ওই দোকান থেকে সংগ্রহ করুন। প্রতিটি ছাড়ে দোকানের নাম, দূরত্ব, মেয়াদ আর কতগুলো বাকি তা লেখা থাকে। বাতিল অর্ডারের ছাড়ে সংগ্রহের সময়ও দেওয়া থাকে।' : 'In Rescue deals, choose Reserve one on the deal, then pick it up at that shop. Every deal shows the shop, its distance, the expiry date and how many are left; cancelled orders also say when to collect by.', 'get_rescue_deals');
  if (has(/safe|why.*(cheap|discount)|near.?expiry|নিরাপদ|কেন সস্তা/)) return bot(bn ? 'এগুলো মেয়াদের কাছাকাছি বা বাতিল অর্ডারের পণ্য, যাতে নষ্ট না হয় তাই কম দামে। মেয়াদ সবসময় ছাড়ের ওপর লেখা থাকে। কেনার আগে তারিখ আর সিল দেখে নিন, আর ঠান্ডা পণ্য তাড়াতাড়ি ফ্রিজে রাখুন।' : 'Rescue deals are good food close to its date, or orders someone cancelled, priced to sell before they go to waste. The expiry date is always printed on the deal. Check the date and the seal when you collect, and get chilled items home to the fridge soon.', 'get_rescue_deals');
  if (has(/deal|offer|discount|rescue|ছাড়|অফার/)) {
    if (!deals.length) return bot(bn ? 'এই মুহূর্তে কাছে কোনো ছাড় নেই।' : 'No rescue deals nearby right now.', 'get_rescue_deals');
    if (has(/expir|soon|today|tomorrow|ending|last|মেয়াদ|শেষ/)) return bot(bn ? `সবচেয়ে আগে শেষ হবে: ${deals.slice(0, 3).map(dealText).join('; ')}।` : `Ending soonest: ${deals.slice(0, 3).map(dealText).join('; ')}.`, 'get_rescue_deals');
    const best = [...deals].sort((x, y) => (y.regular - y.price) - (x.regular - x.price))[0];
    return bot(bn ? `কাছের দোকানে ${deals.length}টি ছাড় চলছে। সবচেয়ে বেশি সাশ্রয়: ${dealText(best)}। Rescue deals পাতায় সব দেখুন।` : `${deals.length} rescue deals are on nearby. The biggest saving: ${dealText(best)}. Rescue deals lists them all.`, 'get_rescue_deals');
  }
  if (has(/saved|favou?rite|wishlist|সেভ|পছন্দ/)) {
    const saved = d.favorites.map(id => name(id));
    return bot(saved.length
      ? bn ? `আপনার সেভ করা পণ্য: ${saved.join(', ')}। Discover-এ “Saved” বেছে দেখুন।` : `You have saved ${saved.join(', ')}. Choose Saved in Discover to see them.`
      : bn ? 'এখনো কিছু সেভ করেননি। Discover-এ পণ্যের হার্ট চাপলে সেভ হবে।' : 'Nothing saved yet. Tap the heart on a product in Discover to save it.', 'get_saved_items');
  }
  function basketReply() {
    const items = Object.keys(d.cart).length;
    if (!items) return bot(bn ? 'আগে Discover থেকে বাস্কেটে কিছু যোগ করুন, তারপর Compare চারটি কাছের দোকানে দাম মিলিয়ে দেখাবে।' : 'Add a few groceries from Discover first. Compare then prices your basket at four nearby shops and finds the cheapest.', 'compare_grocery_prices');
    const quotes = compareBasket(d.cart, shopPrices, shops.map(x => x.id)).quotes.filter(x => !x.missing.length).sort((x, y) => x.total - y.total);
    const top = quotes[0];
    return bot(top
      ? bn ? `আপনার ${items}টি পণ্যের বাস্কেট সবচেয়ে সস্তা ${shopName(top.shopId)}-এ: ${money(top.total)}। পুরো তুলনা Compare পাতায়।` : `Your ${items}-item basket is cheapest at ${shopName(top.shopId)}, ${money(top.total)} in total. Compare shows every shop side by side.`
      : bn ? 'কোনো একটি দোকানে সব পণ্য নেই। Compare পাতায় ভাগ করে কেনার হিসাব দেখুন।' : 'No single shop stocks your whole basket. Compare shows the cheapest way to split it.', 'compare_grocery_prices');
  }
  if (has(/near|shop|open|hour|close|দোকান|খোলা/)) {
    const list = [...shops].sort((x, y) => x.distanceKm - y.distanceKm).slice(0, 3).map(s => bn ? `${s.name} ${s.distanceKm} কিমি (${s.hours})` : `${s.name}, ${s.distanceKm} km, open ${s.hours}`).join('; ');
    return bot(bn ? `কাছের দোকান: ${list}। Nearby পাতায় মানচিত্রে দেখুন।` : `Closest shops: ${list}. Nearby shows them on a map.`, 'find_nearby_shops');
  }
  if (has(/genuine|fake|real|authentic|counterfeit|আসল|নকল/)) return bot(bn ? 'Authenticity পাতায় লেবেলের ছবি তুলুন। কী কী মিলিয়ে দেখবেন তার তালিকা পাবেন: ব্যাচ নম্বর, মেয়াদ, BSTI চিহ্ন, সিল। এটা সন্দেহ ধরিয়ে দেয়, আসল না নকল প্রমাণ করে না।' : 'Open Authenticity and photograph the label. You get a list of things to look at, such as the batch number, dates, BSTI mark and seal. It flags doubts; it cannot prove a pack is real or fake.', 'check_pack_label');

  return bot(retailer
    ? bn ? 'দুঃখিত, এ প্রশ্নটি আমার আওতার বাইরে। আমি আপনার দোকানের স্টক, মেয়াদের ঝুঁকি, সরবরাহকারীকে ফেরত, অফার, বাকি আর বিক্রি নিয়ে সাহায্য করতে পারি। নিচের কোনো প্রশ্ন দিয়ে শুরু করতে পারেন।' : 'I’m sorry, that’s outside what I can help with. I’m here for your shop: stock, expiry risk, supplier returns, offers, baki and sales. One of the suggestions below is a good place to start.'
    : bn ? 'দুঃখিত, এ প্রশ্নটি আমার আওতার বাইরে। আমি বাজারের দাম মেলানো, কাছের ছাড়, কাছের দোকান আর প্যাকেট যাচাই নিয়ে সাহায্য করতে পারি।' : 'I’m sorry, that’s outside what I can help with. I’m here for your grocery shopping: comparing prices, rescue deals, shops nearby and checking a pack. One of the suggestions below is a good place to start.');
}

/** "UHT milk" stays as is; "Sliced bread" becomes "sliced bread" mid-sentence. */
const low = (s: string) => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;

/** The product a question names. A full name beats a partial one ("ice cream" over "cooking cream"); `bonus` breaks ties. */
function findProduct(t: string, d: Demo, bonus: (p: Demo['products'][number]) => number = () => 0) {
  const words = t.split(/[^a-z0-9]+/);
  const score = (p: Demo['products'][number]) => {
    const n = p.name.toLowerCase();
    const hit = t.includes(n) || (!!p.nameBn && t.includes(p.nameBn)) ? 10 : n.split(/[^a-z0-9]+/).filter(w => w.length > 2 && words.some(x => x.startsWith(w))).length * 3;
    return hit && hit + bonus(p);
  };
  return d.products.map(p => [p, score(p)] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].name.length - b[0].name.length)[0]?.[0];
}

/** Rescue deals a shopper can see: this shop's published FreshDeal markdowns plus other shops' deals, soonest expiry first. */
function liveDeals(d: Demo): RescueDeal[] {
  const own: RescueDeal[] = d.batches
    .filter(b => d.offers[b.id]?.published !== undefined && b.expiresOn >= DEMO_TODAY && b.qty > 0)
    .map(b => ({ id: `own-${b.id}`, kind: 'freshdeal', productId: b.productId, shopId: OWN_SHOP_ID, price: discountedPrice(b.price, d.offers[b.id].published!), regular: b.price, qty: atRisk(b) || b.qty, note: '', expiresOn: b.expiresOn }));
  return [...own, ...otherDeals].sort((x, y) => x.expiresOn.localeCompare(y.expiresOn));
}

/** Answers a return question from the supplier terms this shop has on file, and only from them. */
function returnReply(t: string, bn: boolean, d: ReturnType<typeof useDemo>): Msg {
  const tool = 'search_supplier_terms';
  const named = d.suppliers.find(s => t.includes(s.name.toLowerCase()) || t.includes(s.name.toLowerCase().split(' ')[0]));
  // A full product name beats a partial one ("ice cream" over "cooking cream"); then the named supplier's products, then ones at risk.
  const product = findProduct(t, d, p => (named?.products.includes(p.id) ? 2 : 0) + (d.batches.some(b => b.productId === p.id && atRisk(b) > 0) ? 1 : 0));
  const supplier = product ? d.supplierOf(product.id) : named;
  const nothing = bn ? 'এ নিয়ে আপনার কোনো শর্ত দেওয়া নেই। Knowledge hub-এ সরবরাহকারীর শর্ত যোগ করুন, তারপর ফেরতের পরামর্শ দেওয়া যাবে।' : 'Nothing on file covers that. Add the supplier’s terms in the Knowledge hub and returns can be suggested from them.';
  if (!supplier) return { role: 'bot', tool, text: nothing };
  const from = supplier.source ?? supplier.attachment ?? (bn ? 'আপনার শর্ত' : 'Your terms');
  if (!product || !supplier.returnPolicy) return { role: 'bot', tool, text: supplier.returnPolicy ? `${from}: ${supplier.returnPolicy}` : bn ? `${supplier.name} বিক্রি না হওয়া পণ্য ফেরত নেয় না (${from})।` : `${supplier.name} does not take unsold stock back (${from}).` };
  const pn = bn ? product.nameBn || product.name : product.name;
  const cutoff = supplier.returnCutoffs[product.id];
  if (cutoff === undefined) return { role: 'bot', tool, text: bn ? `${supplier.name}-এর শর্তে ${pn} ফেরতের কথা নেই (${from})। তাই ট্রান্সফার বা ছাড়ই উপায়।` : `${supplier.name}${supplier.name.endsWith('s') ? '’' : '’s'} terms do not cover returning ${low(product.name)} (${from}), so a transfer or markdown are the routes left.` };
  const batch = d.batches.filter(b => b.productId === product.id).sort((a, b) => (atRisk(b) > 0 ? 1 : 0) - (atRisk(a) > 0 ? 1 : 0) || a.expiresOn.localeCompare(b.expiresOn))[0];
  const by = batch && returnBy(batch, supplier);
  const settle = supplier.returnCredit === 1 ? (bn ? 'বদলে নতুন পণ্য দেয়' : 'replaced with fresh stock') : bn ? `খরচের ${Math.round(supplier.returnCredit * 100)}%-এর ক্রেডিট নোট দেয়` : `for a credit note worth ${Math.round(supplier.returnCredit * 100)}% of cost`;
  const rule = cutoff === null
    ? bn ? `${supplier.name} পরের ডেলিভারিতে ${pn} ফেরত নেয়, ${settle} (${from})।` : `${from}: ${supplier.name} takes ${low(product.name)} back on the next delivery, ${settle}.`
    : bn ? `${supplier.name} মেয়াদের অন্তত ${cutoff} দিন বাকি থাকতে না খোলা ${pn} ফেরত নেয়, ${settle} (${from})।` : `${from}: ${supplier.name} takes unopened ${low(product.name)} back while at least ${cutoff} days of shelf life remain, ${settle}.`;
  const status = !batch || by === null || by === undefined ? ''
    : by < DEMO_TODAY ? (bn ? ` ${formatDate(batch.expiresOn)}-এ মেয়াদ শেষ হওয়া ব্যাচের সেই সময় ${formatDate(by)}-এ পেরিয়ে গেছে, তাই ট্রান্সফার বা ছাড়ই উপায়।` : ` The batch expiring ${formatDate(batch.expiresOn)} passed that window on ${formatDate(by)}, so a transfer or markdown are the routes left.`)
    : (bn ? ` ${formatDate(batch.expiresOn)}-এ মেয়াদ শেষ হওয়া ব্যাচ ${formatDate(by)} পর্যন্ত ফেরত দেওয়া যাবে।` : ` The batch expiring ${formatDate(batch.expiresOn)} can go back until ${formatDate(by)}.`);
  return { role: 'bot', tool, text: rule + status };
}

export { low };

const suggestions = {
  retailer: {
    en: ['What should I restock?', 'What is about to expire?', 'Can I return milk?', 'Who owes baki?', 'How are sales this week?', 'Which offers are live?', 'Any requests from nearby shops?', 'How do I add supplier terms?'],
    bn: ['কী স্টক কিনব?', 'মেয়াদ শেষ হচ্ছে কী?', 'দুধ কি ফেরত দেওয়া যাবে?', 'মোট বাকি কত?', 'এই সপ্তাহের বিক্রি কেমন?', 'কোন অফার চালু আছে?', 'পাশের দোকানের অনুরোধ আছে?', 'সরবরাহকারীর শর্ত কীভাবে যোগ করব?'],
  },
  customer: {
    en: ['Where is my basket cheapest?', 'Where is milk cheapest?', 'Any deals nearby?', 'Which deals expire soonest?', 'How do I pick up a deal?', 'What is in my basket?', 'Which shops are open near me?', 'Is this pack genuine?'],
    bn: ['বাস্কেট কোথায় সস্তা?', 'দুধের দাম কোথায় কম?', 'কাছে কোনো ছাড় আছে?', 'কোন ছাড়ের মেয়াদ আগে শেষ?', 'ছাড়ের পণ্য কীভাবে নেব?', 'বাস্কেটে কী আছে?', 'কাছের কোন দোকান খোলা?', 'প্যাকেটটা কি আসল?'],
  },
};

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
    return <button type="button" className="btn btn--dark copilot-launch min-h-[48px]" onClick={() => setCopilotOpen(true)}><Sparkles size={18} aria-hidden="true" /> {bn ? 'ShodAI 360-কে জিজ্ঞেস করুন' : 'Ask ShodAI 360'}</button>;
  }
  const prompts = suggestions[retailer ? 'retailer' : 'customer'][bn ? 'bn' : 'en'];
  const asked = new Set(msgs.filter(m => m.role === 'me').map(m => m.text));

  return (
    <section className="copilot" aria-label="ShodAI 360">
      <header className="copilot__head">
        <span className="copilot__mark" aria-hidden="true"><img src="/shodai-mark.svg" alt="" width={28} height={28} /></span>
        <div className="min-w-0 flex-1">
          <p className="copilot__name">ShodAI <span>360</span></p>
          <p className="copilot__sub">{retailer ? (bn ? 'আপনার দোকানের AI সহকারী' : 'Your AI shop assistant') : (bn ? 'আপনার বাজারের AI সহকারী' : 'Your AI grocery helper')}</p>
        </div>
        <button type="button" className="btn btn--night copilot__lang" onClick={() => setLang(bn ? 'en' : 'bn')} lang={bn ? 'en' : 'bn'}>{bn ? 'English' : 'বাংলা'}</button>
        <button type="button" className="icon-btn copilot__close" aria-label={bn ? 'বন্ধ করুন' : 'Close ShodAI 360'} onClick={() => setCopilotOpen(false)}><X size={18} /></button>
      </header>
      <div className="copilot__log" aria-live="polite">
        {msgs.length === 0 && <div className="copilot__hello" lang={bn ? 'bn' : 'en'}>
          <p className="copilot__hello-title">{bn ? 'কী জানতে চান?' : 'What would you like to know?'}</p>
          <p className="muted text-sm">{retailer ? (bn ? 'উত্তর আসে আপনার দোকানের মজুত, বিক্রি, বাকি আর সরবরাহকারীর শর্ত থেকে।' : 'Answers come from your own stock, sales, khata and supplier terms.') : (bn ? 'উত্তর আসে কাছের দোকানের দাম আর ছাড় থেকে।' : 'Answers come from prices and deals at shops near you.')}</p>
          <div className="copilot__grid">
            {prompts.map((p, i) => <button key={p} type="button" className={`suggest ${i % 2 ? 'suggest--leaf' : 'suggest--accent'}`} onClick={() => send(p)}>{p}</button>)}
          </div>
        </div>}
        {msgs.map((m, i) => m.role === 'me'
          ? <p key={i} className="bubble bubble--me">{m.text}</p>
          : <div key={i} className="copilot__row">
              <span className="copilot__avatar" aria-hidden="true"><img src="/shodai-mark.svg" alt="" width={18} height={18} /></span>
              <div className="grid min-w-0 gap-1">
                {m.tool && <p className="tool-call">{bn ? 'তথ্যের উৎস:' : 'Would call:'} {m.tool}</p>}
                <p className="bubble bubble--bot">{m.text}</p>
              </div>
            </div>)}
        <div ref={end} />
      </div>
      {msgs.length > 0 && <div className="copilot__more">
        {prompts.filter(p => !asked.has(p)).map((p, i) => <button key={p} type="button" className={`suggest ${i % 2 ? 'suggest--leaf' : 'suggest--accent'}`} onClick={() => send(p)}>{p}</button>)}
      </div>}
      <form className="copilot__form" onSubmit={e => { e.preventDefault(); send(input); }}>
        <input className="input" aria-label={bn ? 'ShodAI 360-কে প্রশ্ন লিখুন' : 'Message ShodAI 360'} placeholder={bn ? 'প্রশ্ন লিখুন…' : retailer ? 'Ask about your shop…' : 'Ask about prices, deals or shops…'} value={input} onChange={e => setInput(e.target.value)} maxLength={300} />
        <button type="submit" className="copilot__send" aria-label={bn ? 'পাঠান' : 'Send'} disabled={!input.trim()}><Send size={18} /></button>
      </form>
    </section>
  );
}
