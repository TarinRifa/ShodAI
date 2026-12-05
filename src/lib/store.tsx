'use client';

// Demo state for the static prototype. What persists, and where:
// - sign-in: sessionStorage (this tab); registered demo accounts: localStorage
// - FreshDeal offers: localStorage, shared by both roles so a published deal shows to shoppers
// - StockBridge requests and StockMind and StockBridge drafts: localStorage, per account
// - everything else (stock, sales, ledger, basket): memory, reset on refresh
// After Dec 11 these actions become calls to the FastAPI service; the screens keep the same shapes.
import { useLanguage } from '@/components/language';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ANSWER_WITHIN_MS, isActive, isDelivery, liveState, rankRiders, seedDeliveries } from './delivery';
import { batches as seedBatches, DEMO_PASSWORD, DEMO_TODAY, ledger as seedLedger, myStockRequests, OWN_SHOP_ID, products as seedProducts, sampleAccounts, seedOffers, seedRiders, seedRidersOnline, seedSuppliers, seedTransfers, shops as sampleShops } from './mock-data';
import { accountError, atRisk, isBdMobile, isDiscount } from './logic';
import { isCoordinates } from './locations';
import { shopTypes, vehicleTypes } from './types';
import type { Account, Delivery, Rider, Batch, Category, LedgerAccount, Offers, OfferState, PaymentMethod, Product, PurchaseDraft, Sale, ShopProfile, StockRequest, Supplier, TransferDraft } from './types';

const KEYS = { accounts: 'shodai.v2.accounts', session: 'shodai.v2.session', offers: 'shodai.v2.offers', requests: 'shodai.v2.requests.', deliveries: 'shodai.v2.deliveries', online: 'shodai.v2.riders.online', ownShop: 'shodai.v2.own-shop' };
const CHANGED = 'shodai:changed';

function readJson<T>(storage: Storage | undefined, key: string, fallback: T): T {
  try { return JSON.parse(storage?.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
}
const str = (v: unknown) => typeof v === 'string';
const isShop = (v: unknown): v is ShopProfile => !!v && typeof v === 'object' && ['name', 'area', 'address', 'hours', 'licence'].every(k => str((v as Record<string, unknown>)[k])) && (shopTypes as readonly unknown[]).includes((v as ShopProfile).type) && ((v as ShopProfile).location === undefined || isCoordinates((v as ShopProfile).location));
const isRiderProfile = (v: unknown) => !!v && typeof v === 'object' && str((v as { nid: unknown }).nid) && (vehicleTypes as readonly unknown[]).includes((v as { vehicle: unknown }).vehicle);
const isAccount = (v: unknown): v is Account => {
  if (!v || typeof v !== 'object') return false;
  const a = v as Account;
  return str(a.email) && str(a.name) && (a.role === 'retailer' || a.role === 'customer' || a.role === 'rider') && (a.phone === undefined || str(a.phone)) && (a.area === undefined || str(a.area)) && (a.shop === undefined || isShop(a.shop)) && (a.rider === undefined || isRiderProfile(a.rider));
};

function subscribe(cb: () => void) {
  window.addEventListener(CHANGED, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(CHANGED, cb); window.removeEventListener('storage', cb); };
}
const emit = () => window.dispatchEvent(new Event(CHANGED));
const snapshot = (kind: 'session' | 'local', key: string) => () => {
  try { return (kind === 'session' ? sessionStorage : localStorage).getItem(key) ?? ''; } catch { return ''; }
};

export type CartLine = { qty: number };
export type DealLine = { dealId: string; productId: string; shopId: string; price: number; qty: number };

type Store = ReturnType<typeof useDemoState>;
const Ctx = createContext<Store | null>(null);

const NO_DELIVERIES: Delivery[] = [];
type OwnShop = { owner: string; phone?: string; shop: ShopProfile };
const savedAccounts = () => readJson<unknown[]>(localStorage, KEYS.accounts, []).filter(isAccount);

function readList<T>(raw: string, valid: (item: unknown) => item is T): T[] {
  try {
    const data: unknown = JSON.parse(raw || '[]');
    return Array.isArray(data) ? data.filter(valid) : [];
  } catch { return []; }
}

/** A list kept in localStorage; `seed` stands in until the first change in this browser. */
function useDraftList<T>(key: string, valid: (item: unknown) => item is T, seed: T[] = []) {
  const raw = useSyncExternalStore(subscribe, snapshot('local', key), () => '');
  const rows = useMemo(() => raw ? readList(raw, valid) : seed, [raw, valid, seed]);
  function update(edit: (rows: T[]) => T[]) {
    try {
      const saved = localStorage.getItem(key);
      localStorage.setItem(key, JSON.stringify(edit(saved === null ? seed : readList(saved, valid))));
      emit();
      return true;
    } catch { return false; }
  }
  return [rows, update] as const;
}

function isPurchaseDraft(value: unknown): value is PurchaseDraft {
  if (!value || typeof value !== 'object') return false;
  const row = value as PurchaseDraft;
  return str(row.productId) && Number.isSafeInteger(row.quantity) && row.quantity > 0 && Number.isFinite(row.unitCost) && row.unitCost >= 0;
}

/** An existing khata, or a new customer's name and mobile. */
export type BakiCustomer = { id: string } | { name: string; phone: string };
/** New baki is due in 7 days unless the owner picks another date. */
export const BAKI_DUE = new Date(Date.parse(DEMO_TODAY) + 7 * 86_400_000).toISOString().slice(0, 10);

function isLedgerAccount(value: unknown): value is LedgerAccount {
  if (!value || typeof value !== 'object') return false;
  const a = value as LedgerAccount;
  return [a.id, a.name, a.phone, a.due, a.lastPayment].every(str) && Number.isFinite(a.balance) && a.balance >= 0 && Array.isArray(a.history);
}

function isSupplier(value: unknown): value is Supplier {
  if (!value || typeof value !== 'object') return false;
  const s = value as Supplier;
  return str(s.id) && str(s.name) && Array.isArray(s.products) && s.products.every(str) && (s.returnPolicy === null || typeof s.returnPolicy === 'string')
    && !!s.returnCutoffs && typeof s.returnCutoffs === 'object' && Number.isFinite(s.returnCredit) && s.returnCredit >= 0 && s.returnCredit <= 1;
}

function isTransferDraft(value: unknown): value is TransferDraft {
  if (!value || typeof value !== 'object') return false;
  const row = value as TransferDraft;
  return [row.id, row.batchId, row.shopId, row.productName].every(str) &&
    Number.isSafeInteger(row.quantity) && row.quantity > 0 && Number.isFinite(row.unitPrice) && row.unitPrice >= 0;
}

function useDemoState() {
  // Session. `ready` is false during prerender and the first client paint, so guards never redirect early.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const sessionRaw = useSyncExternalStore(subscribe, snapshot('session', KEYS.session), () => '');
  const account = useMemo(() => { try { const p: unknown = JSON.parse(sessionRaw || 'null'); return isAccount(p) ? p : null; } catch { return null; } }, [sessionRaw]);
  const accountsRaw = useSyncExternalStore(subscribe, snapshot('local', KEYS.accounts), () => '');
  // The demo has one stocked shop. Whichever shop owner signs in runs it under their own shop's name, and every
  // tab (shoppers, riders) shows that name, until the backend gives each owner their own stock.
  const ownRaw = useSyncExternalStore(subscribe, snapshot('local', KEYS.ownShop), () => '');
  const ownShop = useMemo(() => {
    try {
      const o: unknown = JSON.parse(ownRaw || 'null');
      if (o && typeof o === 'object' && str((o as OwnShop).owner) && isShop((o as OwnShop).shop)) return o as OwnShop;
    } catch { /* falls back to the sample shop */ }
    return { owner: sampleAccounts.retailer.email, phone: sampleAccounts.retailer.phone, shop: sampleAccounts.retailer.shop! };
  }, [ownRaw]);
  useEffect(() => {
    if (account?.role !== 'retailer' || !account.shop) return;
    const next = JSON.stringify({ owner: account.from ?? account.email, phone: account.phone, shop: account.shop });
    try { if (localStorage.getItem(KEYS.ownShop) !== next) { localStorage.setItem(KEYS.ownShop, next); emit(); } } catch { /* stays on the sample name */ }
  }, [account]);
  const shops = useMemo(() => sampleShops.map(s => s.id === OWN_SHOP_ID ? { ...s, name: ownShop.shop.name, area: ownShop.shop.area, hours: ownShop.shop.hours } : s), [ownShop]);
  const shopName = useCallback((id: string) => shops.find(s => s.id === id)?.name ?? id, [shops]);
  const shopProfiles = useMemo(() => {
    const retailers = readList(accountsRaw, isAccount).filter(a => a.role === 'retailer' && a.shop);
    return retailers.map(({ email, from, shop }) => ({ id: (from ?? email) === ownShop.owner ? OWN_SHOP_ID : `local-${email}`, shop: shop! }));
  }, [accountsRaw, ownShop]);

  /** Returns the signed-in account, or an error message. */
  function signIn(email: string, password: string): Account | string {
    const address = email.trim().toLowerCase();
    const found = [...savedAccounts(), ...Object.values(sampleAccounts)].find(a => a.email === address || a.from === address); // saved first: an edited profile wins over the seeded one
    if (!found) return 'No account uses that email. Create one, or use quick access.';
    // shortcut: registered accounts keep no password in this front end, so any 8+ characters open them; Supabase Auth replaces this.
    const isSample = Object.values(sampleAccounts).some(a => a.email === (found.from ?? found.email));
    if (isSample ? password !== DEMO_PASSWORD : password.length < 8) return 'That password is not right.';
    try { sessionStorage.setItem(KEYS.session, JSON.stringify(found)); emit(); return found; } catch { return 'Turn on browser storage to sign in.'; }
  }
  function register(input: Omit<Account, 'email'> & { email: string; password: string }): Account | string {
    const { password, ...rest } = input;
    const account: Account = { ...rest, email: input.email.trim().toLowerCase(), name: input.name.trim(), phone: input.phone?.trim() || undefined, area: input.area?.trim() || undefined };
    if (account.role !== 'retailer') delete account.shop;
    if (account.role !== 'rider') delete account.rider;
    else account.rider = { ...account.rider!, nid: account.rider!.nid.replace(/[\s-]/g, ''), plate: account.rider!.plate?.trim() || undefined };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email)) return 'Enter a valid email address.';
    const problem = accountError(account);
    if (problem) return problem;
    if (password.length < 8) return 'Use at least 8 characters for the password.';
    const saved = savedAccounts();
    if ([...Object.values(sampleAccounts), ...saved].some(a => a.email === account.email)) return 'That email already has an account. Sign in instead.';
    try {
      localStorage.setItem(KEYS.accounts, JSON.stringify([...saved, account]));
      sessionStorage.setItem(KEYS.session, JSON.stringify(account));
      emit();
      return account;
    } catch { return 'Turn on browser storage to create an account.'; }
  }
  /** Saves profile edits for the signed-in account; the role stays fixed. A new email carries this account's saved lists along. Returns an error message or null. */
  function updateProfile(patch: Pick<Account, 'name' | 'phone' | 'area' | 'shop'> & { rider?: Account['rider']; email?: string }): string | null {
    if (!account) return 'Sign in first.';
    const email = (patch.email ?? account.email).trim().toLowerCase();
    const from = account.from ?? (Object.values(sampleAccounts).some(a => a.email === account.email) ? account.email : undefined);
    const next: Account = { ...account, ...patch, email, from: from === email ? undefined : from, name: patch.name.trim(), phone: patch.phone?.trim() || undefined, area: patch.area?.trim() || undefined };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
    const problem = accountError(next);
    if (problem) return problem;
    const moved = email !== account.email;
    if (moved && email !== from && [...Object.values(sampleAccounts), ...savedAccounts()].some(a => a.email === email || a.from === email)) return 'That email already has an account.';
    try {
      if (moved) for (const prefix of [KEYS.requests, 'shodai.v2.transfers.', 'shodai.v2.purchases.', 'shodai.v2.ledger.', 'shodai.v2.suppliers.']) {
        const kept = localStorage.getItem(prefix + account.email);
        if (kept !== null) { localStorage.setItem(prefix + email, kept); localStorage.removeItem(prefix + account.email); }
      }
      localStorage.setItem(KEYS.accounts, JSON.stringify([...savedAccounts().filter(a => a.email !== account.email && a.email !== next.email && (!from || a.from !== from)), next]));
      sessionStorage.setItem(KEYS.session, JSON.stringify(next));
      emit();
      return null;
    } catch { return 'Turn on browser storage to save your profile.'; }
  }
  function signOut() { try { sessionStorage.removeItem(KEYS.session); } catch { /* nothing stored */ } emit(); }

  // Inventory (memory).
  const [products, setProducts] = useState<Product[]>(seedProducts);
  const [batches, setBatches] = useState<Batch[]>(seedBatches);
  const [salesToday, setSalesToday] = useState(0);
  const [salesLog, setSalesLog] = useState<Sale[]>([]);
  const stockOf = useCallback((productId: string) => batches.filter(b => b.productId === productId).reduce((t, b) => t + b.qty, 0), [batches]);

  /** Sells from the earliest-expiring batch first; refuses to take stock below zero. A baki sale goes on the customer's khata. */
  function recordSale(productId: string, qty: number, method: PaymentMethod = 'Cash', customer?: BakiCustomer): string | null {
    if (!Number.isInteger(qty) || qty < 1) return 'Enter a whole quantity of 1 or more.';
    if (qty > stockOf(productId)) return `Only ${stockOf(productId)} in stock.`;
    if (method === 'Baki') { const problem = customer ? customerError(customer) : 'Choose who takes it on baki.'; if (problem) return problem; }
    let left = qty;
    const sorted = [...batches].sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
    const taken = new Map<string, number>();
    for (const b of sorted) {
      if (b.productId !== productId || left === 0) continue;
      const t = Math.min(b.qty, left);
      taken.set(b.id, t);
      left -= t;
    }
    const revenue = sorted.filter(b => taken.has(b.id)).reduce((t, b) => t + b.price * (taken.get(b.id) ?? 0), 0);
    setBatches(bs => bs.map(b => taken.has(b.id) ? { ...b, qty: b.qty - (taken.get(b.id) ?? 0), expectedSalesBeforeExpiry: Math.max(0, b.expectedSalesBeforeExpiry - (taken.get(b.id) ?? 0)) } : b));
    setSalesToday(s => s + revenue);
    const name = products.find(p => p.id === productId)?.name ?? productId;
    setSalesLog(l => [{ id: `S-${1049 + l.length}`, time: 'Just now', items: `${name} ×${qty}`, amount: revenue, method }, ...l]);
    if (method === 'Baki' && customer) addBaki(customer, revenue, `${name} ×${qty}`);
    return null;
  }
  function addProduct(input: { name: string; photo?: string; category: Category; pack: string; unit: string; qty: number; costPrice: number; price: number; expiresOn: string }) {
    const id = `new-${Date.now()}`;
    setProducts(ps => [...ps, { id, name: input.name, photo: input.photo, nameBn: '', pack: input.pack, unit: input.unit, category: input.category, supplierId: 'harvest' }]);
    setBatches(bs => [...bs, { id: `b-${id}`, productId: id, qty: input.qty, costPrice: input.costPrice, price: input.price, receivedOn: '2026-12-05', expiresOn: input.expiresOn, expectedSalesBeforeExpiry: input.qty }]);
  }

  function addStock(productId: string, input: Pick<Batch, 'qty' | 'costPrice' | 'price' | 'expiresOn'>) {
    if (!products.some(p => p.id === productId) || ![input.qty, input.costPrice, input.price].every(n => Number.isSafeInteger(n) && n > 0 && n <= 100000) || !/^\d{4}-\d{2}-\d{2}$/.test(input.expiresOn) || input.expiresOn < DEMO_TODAY) return false;
    const id = crypto.randomUUID();
    setBatches(bs => [...bs, { ...input, id, productId, receivedOn: DEMO_TODAY, expectedSalesBeforeExpiry: input.qty }]);
    return true;
  }

  // FreshDeal offers (localStorage, shared across roles).
  const offersRaw = useSyncExternalStore(subscribe, snapshot('local', KEYS.offers), () => '');
  const offers: Offers = useMemo(() => {
    const out: Offers = {};
    try {
      const saved: unknown = offersRaw ? JSON.parse(offersRaw) : seedOffers;
      if (saved && typeof saved === 'object') for (const [id, v] of Object.entries(saved as Record<string, OfferState>)) {
        const o = { draft: isDiscount(v?.draft) ? v.draft : undefined, published: isDiscount(v?.published) ? v.published : undefined };
        if (o.draft !== undefined || o.published !== undefined) out[id] = o;
      }
    } catch { /* corrupt storage reads as no offers */ }
    return out;
  }, [offersRaw]);
  const [offersFallback, setOffersFallback] = useState<Offers | null>(null);
  function saveOffer(batchId: string, state: OfferState) {
    const next = { ...(offersFallback ?? offers), [batchId]: state }; // the first save keeps the seeded offers
    try { localStorage.setItem(KEYS.offers, JSON.stringify(next)); setOffersFallback(null); emit(); } catch { setOffersFallback(next); }
  }

  // StockBridge requests (localStorage, per account).
  const reqKey = KEYS.requests + (account?.email ?? 'none');
  const reqRaw = useSyncExternalStore(subscribe, snapshot('local', reqKey), () => '');
  const requests: StockRequest[] = useMemo(() => {
    try {
      if (!reqRaw) return myStockRequests;
      const d: unknown = JSON.parse(reqRaw);
      return Array.isArray(d) ? d.filter((r): r is StockRequest => r && typeof r.id === 'string' && typeof r.productName === 'string' && typeof r.quantity === 'number' && ['open', 'cancelled', 'accepted', 'declined'].includes(r.status)) : [];
    } catch { return []; }
  }, [reqRaw]);
  function saveRequests(next: StockRequest[]) { try { localStorage.setItem(reqKey, JSON.stringify(next)); emit(); return true; } catch { return false; } }
  const addRequest = (productName: string, unit: string, quantity: number) => saveRequests([{ id: crypto.randomUUID?.() ?? String(Date.now()), productName, unit, quantity, status: 'open' }, ...requests]);
  const cancelRequest = (id: string) => saveRequests(requests.map(r => r.id === id ? { ...r, status: 'cancelled' } : r));

  // Recovery actions drafted in this session (memory).
  const [drafts, setDrafts] = useState<Record<string, true>>({});
  const draft = (key: string) => setDrafts(d => ({ ...d, [key]: true }));

  const [purchaseDrafts, updatePurchases] = useDraftList(`shodai.v2.purchases.${account?.email ?? 'none'}`, isPurchaseDraft);
  const [transferDrafts, updateTransfers] = useDraftList(`shodai.v2.transfers.${account?.email ?? 'none'}`, isTransferDraft, seedTransfers);

  function savePurchase(row: PurchaseDraft) {
    if (account?.role !== 'retailer' || !isPurchaseDraft(row)) return false;
    return updatePurchases(rows => rows.some(item => item.productId === row.productId)
      ? rows.map(item => item.productId === row.productId ? row : item)
      : [...rows, row]);
  }

  const removePurchase = (productId: string) => updatePurchases(rows => rows.filter(row => row.productId !== productId));

  function saveTransfer(row: TransferDraft) {
    const batch = batches.find(item => item.id === row.batchId);
    if (account?.role !== 'retailer' || !batch || !isTransferDraft(row)) return false;
    let added = false;
    const saved = updateTransfers(rows => {
      const reserved = rows.filter(item => item.batchId === row.batchId).reduce((total, item) => total + item.quantity, 0);
      if (rows.some(item => item.id === row.id) || row.quantity > atRisk(batch) - reserved) return rows;
      added = true;
      return [...rows, row];
    });
    return saved && added;
  }

  const removeTransfer = (id: string) => updateTransfers(rows => rows.filter(row => row.id !== id));

  // Smart Baki (localStorage, per account).
  const [ledger, updateLedger] = useDraftList(`shodai.v2.ledger.${account?.email ?? 'none'}`, isLedgerAccount, seedLedger);
  function customerError(c: BakiCustomer) {
    if ('id' in c) return ledger.some(a => a.id === c.id) ? null : 'Choose a customer.';
    if (!c.name.trim()) return 'Add the customer’s name.';
    return isBdMobile(c.phone) ? null : 'Use an 11-digit mobile number, for example 01712-345678.';
  }
  /** Puts an amount on a customer's khata, opening one for a new customer. The earlier due date wins, so new baki never hides a late one. */
  function addBaki(c: BakiCustomer, amount: number, note: string, due = BAKI_DUE): string | null {
    const problem = customerError(c);
    if (problem) return problem;
    if (!Number.isInteger(amount) || amount < 1) return 'Enter a whole amount of 1 or more.';
    const entry = { date: DEMO_TODAY, kind: 'baki' as const, amount, note: note.trim() || undefined };
    updateLedger(rows => 'id' in c
      ? rows.map(a => a.id !== c.id ? a : { ...a, balance: a.balance + amount, due: a.balance > 0 && a.due !== '—' && a.due < due ? a.due : due, history: [entry, ...a.history] })
      : [...rows, { id: `l-${Date.now()}`, name: c.name.trim(), phone: c.phone.trim(), balance: amount, due, lastPayment: '—', history: [entry] }]);
    return null;
  }
  /** Records a repayment; never takes a balance below zero. */
  const recordPayment = (id: string, amount: number) => updateLedger(l => l.map(a => {
    if (a.id !== id) return a;
    const paid = Math.min(amount, a.balance);
    const balance = a.balance - paid;
    return { ...a, balance, due: balance === 0 ? '—' : a.due, lastPayment: DEMO_TODAY, history: [{ date: DEMO_TODAY, kind: 'paid' as const, amount: paid }, ...a.history] };
  }));

  // Supplier terms the owner entered (localStorage, per shop).
  const [suppliers, updateSuppliers] = useDraftList(`shodai.v2.suppliers.${account?.email ?? 'none'}`, isSupplier, seedSuppliers);
  const supplierOf = (productId: string) => suppliers.find(s => s.products.includes(productId));
  /** Adds a supplier's terms. A product delivered by one supplier only, so the new entry takes over any products it lists. */
  function addSupplier(input: Omit<Supplier, 'id'>): string | null {
    if (account?.role !== 'retailer') return 'Sign in as a shop to add supplier terms.';
    if (!input.name.trim()) return 'Add the supplier’s name.';
    if (!input.products.length) return 'Choose at least one product they supply.';
    if (suppliers.some(s => s.name.trim().toLowerCase() === input.name.trim().toLowerCase())) return 'That supplier is already on file. Remove it first to replace its terms.';
    const row: Supplier = { ...input, id: `sup-${Date.now()}`, name: input.name.trim() };
    if (!isSupplier(row)) return 'Check the return terms.';
    const taken = (s: Supplier) => ({ ...s, products: s.products.filter(p => !row.products.includes(p)), returnCutoffs: Object.fromEntries(Object.entries(s.returnCutoffs).filter(([p]) => !row.products.includes(p))) });
    return updateSuppliers(rows => [...rows.map(taken), row]) ? null : 'Could not save in this browser.';
  }
  const removeSupplier = (id: string) => updateSuppliers(rows => rows.filter(s => s.id !== id));

  // Shopper basket (memory).
  const [cart, setCart] = useState<Record<string, number>>({});
  const [dealLines, setDealLines] = useState<DealLine[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const setQty = (productId: string, qty: number) => setCart(c => { const n = { ...c }; if (qty <= 0) delete n[productId]; else n[productId] = qty; return n; });
  const addDeal = (line: Omit<DealLine, 'qty'>, max: number) => setDealLines(ls => {
    const found = ls.find(l => l.dealId === line.dealId);
    if (found) return ls.map(l => l.dealId === line.dealId ? { ...l, qty: Math.min(max, l.qty + 1) } : l);
    return [...ls, { ...line, qty: 1 }];
  });
  const removeDeal = (dealId: string) => setDealLines(ls => ls.filter(l => l.dealId !== dealId));
  const toggleFavorite = (id: string) => setFavorites(f => f.includes(id) ? f.filter(x => x !== id) : [...f, id]);

  // Deliveries and riders (localStorage, shared by every role so a shop, its rider and the shopper see one job).
  const [savedDeliveries, updateDeliveries] = useDraftList(KEYS.deliveries, isDelivery, NO_DELIVERIES);
  // Jobs to or from our shop carry the signed-in owner's shop name, address and phone.
  const deliveries = useMemo(() => {
    const own = { name: ownShop.shop.name, address: ownShop.shop.address, phone: ownShop.phone };
    return savedDeliveries.map(d => d.shopId !== OWN_SHOP_ID && d.requesterShopId !== OWN_SHOP_ID ? d
      : { ...d, from: d.shopId === OWN_SHOP_ID ? { ...d.from, ...own } : d.from, to: d.requesterShopId === OWN_SHOP_ID ? { ...d.to, ...own } : d.to });
  }, [savedDeliveries, ownShop]);
  useEffect(() => {
    if (!ready) return;
    try { if (localStorage.getItem(KEYS.deliveries) === null) { localStorage.setItem(KEYS.deliveries, JSON.stringify(seedDeliveries(Date.now()))); emit(); } } catch { /* storage off: the demo shows no jobs */ }
  }, [ready]);
  const onlineRaw = useSyncExternalStore(subscribe, snapshot('local', KEYS.online), () => '');
  const online: Record<string, boolean> = useMemo(() => { try { return { ...seedRidersOnline, ...JSON.parse(onlineRaw || '{}') }; } catch { return seedRidersOnline; } }, [onlineRaw]);
  const riders: Rider[] = useMemo(() => {
    const registered = readList(accountsRaw, isAccount).filter(a => a.role === 'rider' && a.rider && !seedRiders.some(r => r.id === (a.from ?? a.email)));
    const fromSession = account?.role === 'rider' && account.rider && !seedRiders.some(r => r.id === (account.from ?? account.email)) && !registered.some(a => a.email === account.email) ? [account] : [];
    return [
      ...seedRiders.map(r => { const a = account?.role === 'rider' && (account.from ?? account.email) === r.id ? account : undefined; return a ? { ...r, name: a.name, phone: a.phone ?? r.phone, vehicle: a.rider?.vehicle ?? r.vehicle, plate: a.rider?.plate } : r; }),
      ...[...registered, ...fromSession].map(a => ({ id: a.email, name: a.name, phone: a.phone ?? '', vehicle: a.rider!.vehicle, plate: a.rider!.plate, rating: 5, trips: 0, base: { x: 58, y: 46 } })),
    ];
  }, [accountsRaw, account]);
  const riderId = account?.role === 'rider' ? (account.from ?? account.email) : null;
  const ridersRef = useRef(riders);
  useEffect(() => { ridersRef.current = riders; }, [riders]);
  /** offline · available · requested (asked, not answered) · busy (on a job). Only available riders get matched. */
  const riderState = useCallback((id: string) => {
    const job = deliveries.find(d => d.riderId === id && isActive(d));
    if (job) return job.status === 'assigned' ? 'requested' as const : 'busy' as const;
    return online[id] ? 'available' as const : 'offline' as const;
  }, [deliveries, online]);

  function setOnline(on: boolean): string | null {
    if (!riderId) return 'Sign in as a rider.';
    if (!on && deliveries.some(d => d.riderId === riderId && (d.status === 'heading' || d.status === 'picked'))) return 'Finish your current delivery before going offline.';
    try {
      localStorage.setItem(KEYS.online, JSON.stringify({ ...JSON.parse(localStorage.getItem(KEYS.online) || '{}'), [riderId]: on }));
      if (!on) updateDeliveries(rows => rows.map(d => d.riderId === riderId && d.status === 'assigned' ? { ...d, status: 'new', riderId: undefined, assignedAt: undefined, riderStart: undefined, matchKm: undefined, declinedBy: [...d.declinedBy, riderId] } : d));
      emit();
      return null;
    } catch { return 'Turn on browser storage to go online.'; }
  }
  const editDelivery = (id: string, edit: (d: Delivery) => Delivery | string) => {
    let problem: string | null = null;
    const ok = updateDeliveries(rows => rows.map(d => { if (d.id !== id) return d; const next = edit(d); if (typeof next === 'string') { problem = next; return d; } return next; }));
    return problem ?? (ok ? null : 'Could not save in this browser.');
  };
  /** A shopper's home-delivery order. ShodAI matches it with the nearest free rider. Returns the new job's id. */
  function placeOrder(input: Omit<Delivery, 'id' | 'code' | 'status' | 'declinedBy' | 'createdAt' | 'otp' | 'kind'> & { otp: string }) {
    const id = `d-${Date.now()}`;
    const code = `SD-${2042 + deliveries.filter(d => d.kind === 'order').length}`;
    updateDeliveries(rows => [{ ...input, id, code, kind: 'order', status: 'new', declinedBy: [], createdAt: Date.now() }, ...rows]);
    return id;
  }
  /** Opens a delivery job for stock we agreed to send a nearby shop. */
  function openTransferJob(input: Omit<Delivery, 'id' | 'code' | 'status' | 'declinedBy' | 'createdAt' | 'kind'>) {
    const found = deliveries.find(d => d.requestId === input.requestId && d.shopId === input.shopId && d.status !== 'cancelled');
    if (found) return found.id;
    const id = `d-${Date.now()}`;
    updateDeliveries(rows => [{ ...input, id, code: `ST-${1181 + deliveries.filter(d => d.kind === 'transfer').length}`, kind: 'transfer', status: 'new', declinedBy: [], createdAt: Date.now() }, ...rows]);
    return id;
  }
  const respond = (id: string, accept: boolean) => editDelivery(id, d => {
    if (d.status !== 'assigned' || d.riderId !== (riderId ?? d.riderId)) return 'This request is no longer waiting for you.';
    if (!accept) return { ...d, status: 'new', riderId: undefined, assignedAt: undefined, riderStart: undefined, matchKm: undefined, declinedBy: [...d.declinedBy, d.riderId!] };
    return { ...d, status: 'heading', acceptedAt: Date.now(), riderStart: d.riderStart ?? riders.find(r => r.id === d.riderId)?.base };
  });
  const markPicked = (id: string) => editDelivery(id, d => d.status !== 'heading' ? 'Accept the job first.' : { ...d, status: 'picked', pickedAt: Date.now() });
  const completeDelivery = (id: string, code: string) => editDelivery(id, d => d.status !== 'picked' ? 'Collect the order first.' : code.trim() !== d.otp ? 'That code does not match. Ask the receiver for the 4-digit code.' : { ...d, status: 'delivered', deliveredAt: Date.now() });
  const cancelOrder = (id: string) => editDelivery(id, d => d.status === 'new' || d.status === 'assigned' ? { ...d, status: 'cancelled', riderId: undefined, riderStart: undefined, matchKm: undefined } : 'The rider has the order already.');
  const resetDeliveries = () => { try { localStorage.setItem(KEYS.deliveries, JSON.stringify(seedDeliveries(Date.now()))); localStorage.removeItem(KEYS.online); emit(); } catch { /* nothing stored */ } };

  // Dispatch runs every second in each open tab, on the shared job list:
  // 1. A new job goes to the nearest free rider (street distance to the shop). Nobody picks by hand.
  // 2. A rider who does not answer in time is skipped and the job moves to the next nearest.
  // 3. Simulated riders (everyone but the signed-in rider and the quick-access one) accept, collect and deliver by themselves.
  useEffect(() => {
    if (!ready) return;
    const tick = setInterval(() => {
      const now = Date.now();
      const bot = (id?: string) => !!id && id !== sampleAccounts.rider.email && id !== riderId && seedRiders.some(r => r.id === id);
      let on: Record<string, boolean> = seedRidersOnline;
      try { on = { ...seedRidersOnline, ...JSON.parse(localStorage.getItem(KEYS.online) || '{}') }; } catch { /* defaults */ }
      const taken = new Set<string>();
      updateDeliveriesIfNeeded(rows => rows.map((d, _i, all) => {
        if (d.status === 'assigned' && d.riderId && !bot(d.riderId) && d.assignedAt && now - d.assignedAt > ANSWER_WITHIN_MS) {
          return { ...d, status: 'new', riderId: undefined, assignedAt: undefined, riderStart: undefined, matchKm: undefined, missedBy: [...(d.missedBy ?? []), d.riderId] };
        }
        if (d.status === 'new' && now - d.createdAt > 1500) {
          const best = rankRiders(d, ridersRef.current, all, on, now).find(x => !taken.has(x.rider.id));
          if (!best) return d;
          taken.add(best.rider.id);
          return { ...d, status: 'assigned', riderId: best.rider.id, assignedAt: now, riderStart: best.spot, matchKm: best.km };
        }
        if (!bot(d.riderId)) return d;
        const rider = seedRiders.find(r => r.id === d.riderId);
        if (d.status === 'assigned' && d.assignedAt && now - d.assignedAt > 4000) return { ...d, status: 'heading', acceptedAt: now, riderStart: d.riderStart ?? rider?.base };
        const live = liveState(d, rider, now);
        if (d.status === 'heading' && live.phase === 'at-shop') return { ...d, status: 'picked', pickedAt: now };
        if (d.status === 'picked' && live.phase === 'at-door' && d.pickedAt && now - d.pickedAt > 8000 + live.km * 60_000) return { ...d, status: 'delivered', deliveredAt: now };
        return d;
      }));
    }, 1000);
    return () => clearInterval(tick);
    function updateDeliveriesIfNeeded(edit: (rows: Delivery[]) => Delivery[]) {
      try {
        const saved = localStorage.getItem(KEYS.deliveries);
        if (saved === null) return;
        const rows = readList(saved, isDelivery);
        const next = edit(rows);
        if (next.some((d, i) => d !== rows[i])) { localStorage.setItem(KEYS.deliveries, JSON.stringify(next)); emit(); }
      } catch { /* storage off */ }
    }
  }, [ready, riderId]);

  // UI.
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4500); return () => clearTimeout(t); }, [toast]);
  const { language: lang, change: setLang } = useLanguage();
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotPrompt, setCopilotPrompt] = useState<string | null>(null);
  const askCopilot = (prompt?: string) => { setCopilotOpen(true); setCopilotPrompt(prompt ?? null); };

  return {
    ready, account, signIn, register, updateProfile, signOut, shopProfiles, shops, shopName,
    products, batches, stockOf, recordSale, addProduct, addStock, salesToday, salesLog,
    offers: offersFallback ?? offers, saveOffer,
    requests, addRequest, cancelRequest,
    drafts, draft, purchaseDrafts, savePurchase, removePurchase, transferDrafts, saveTransfer, removeTransfer,
    ledger, recordPayment, addBaki,
    suppliers, supplierOf, addSupplier, removeSupplier,
    deliveries, riders, riderId, riderState, online, setOnline, placeOrder, openTransferJob, respond, markPicked, completeDelivery, cancelOrder, resetDeliveries,
    cart, setQty, dealLines, addDeal, removeDeal, favorites, toggleFavorite,
    toast, notify: setToast, lang, setLang,
    copilotOpen, setCopilotOpen, copilotPrompt, setCopilotPrompt, askCopilot,
  };
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  return <Ctx.Provider value={useDemoState()}>{children}</Ctx.Provider>;
}

export function useDemo() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDemo must be used inside DemoProvider');
  return v;
}
