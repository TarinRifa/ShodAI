'use client';

// Demo state for the static prototype. What persists, and where:
// - sign-in: sessionStorage (this tab); registered demo accounts: localStorage
// - FreshDeal offers: localStorage, shared by both roles so a published deal shows to shoppers
// - StockBridge requests and StockMind and StockBridge drafts: localStorage, per account
// - everything else (stock, sales, ledger, basket): memory, reset on refresh
// After Dec 11 these actions become calls to the FastAPI service; the screens keep the same shapes.
import { useLanguage } from '@/components/language';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { batches as seedBatches, DEMO_PASSWORD, DEMO_TODAY, ledger as seedLedger, OWN_SHOP_ID, products as seedProducts, sampleAccounts } from './mock-data';
import { accountError, atRisk, isDiscount } from './logic';
import { isCoordinates } from './locations';
import { shopTypes } from './types';
import type { Account, Batch, Category, LedgerAccount, Offers, OfferState, Product, PurchaseDraft, Sale, ShopProfile, StockRequest, TransferDraft } from './types';

const KEYS = { accounts: 'shodai.v2.accounts', session: 'shodai.v2.session', offers: 'shodai.v2.offers', requests: 'shodai.v2.requests.' };
const CHANGED = 'shodai:changed';

function readJson<T>(storage: Storage | undefined, key: string, fallback: T): T {
  try { return JSON.parse(storage?.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
}
const str = (v: unknown) => typeof v === 'string';
const isShop = (v: unknown): v is ShopProfile => !!v && typeof v === 'object' && ['name', 'area', 'address', 'hours', 'licence'].every(k => str((v as Record<string, unknown>)[k])) && (shopTypes as readonly unknown[]).includes((v as ShopProfile).type) && ((v as ShopProfile).location === undefined || isCoordinates((v as ShopProfile).location));
const isAccount = (v: unknown): v is Account => {
  if (!v || typeof v !== 'object') return false;
  const a = v as Account;
  return str(a.email) && str(a.name) && (a.role === 'retailer' || a.role === 'customer') && (a.phone === undefined || str(a.phone)) && (a.area === undefined || str(a.area)) && (a.shop === undefined || isShop(a.shop));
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

const savedAccounts = () => readJson<unknown[]>(localStorage, KEYS.accounts, []).filter(isAccount);

function readList<T>(raw: string, valid: (item: unknown) => item is T): T[] {
  try {
    const data: unknown = JSON.parse(raw || '[]');
    return Array.isArray(data) ? data.filter(valid) : [];
  } catch { return []; }
}

function useDraftList<T>(key: string, valid: (item: unknown) => item is T) {
  const raw = useSyncExternalStore(subscribe, snapshot('local', key), () => '');
  const rows = useMemo(() => readList(raw, valid), [raw, valid]);
  function update(edit: (rows: T[]) => T[]) {
    try {
      localStorage.setItem(key, JSON.stringify(edit(readList(localStorage.getItem(key) ?? '', valid))));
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
  const shopProfiles = useMemo(() => {
    const retailers = readList(accountsRaw, isAccount).filter(a => a.role === 'retailer' && a.shop);
    return retailers.map(({ email, shop }) => ({ id: email === sampleAccounts.retailer.email ? OWN_SHOP_ID : `local-${email}`, shop: shop! }));
  }, [accountsRaw]);

  /** Returns the signed-in account, or an error message. */
  function signIn(email: string, password: string): Account | string {
    const address = email.trim().toLowerCase();
    const found = [...savedAccounts(), ...Object.values(sampleAccounts)].find(a => a.email === address); // saved first: an edited profile wins over the seeded one
    if (!found) return 'No account uses that email. Create one, or use quick access.';
    // shortcut: registered accounts keep no password in this front end, so any 8+ characters open them; Supabase Auth replaces this.
    const isSample = Object.values(sampleAccounts).some(a => a.email === found.email);
    if (isSample ? password !== DEMO_PASSWORD : password.length < 8) return 'That password is not right.';
    try { sessionStorage.setItem(KEYS.session, JSON.stringify(found)); emit(); return found; } catch { return 'Turn on browser storage to sign in.'; }
  }
  function register(input: Omit<Account, 'email'> & { email: string; password: string }): Account | string {
    const { password, ...rest } = input;
    const account: Account = { ...rest, email: input.email.trim().toLowerCase(), name: input.name.trim(), phone: input.phone?.trim() || undefined, area: input.area?.trim() || undefined };
    if (account.role === 'customer') delete account.shop;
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
  /** Saves profile edits for the signed-in account. Email and role stay fixed. Returns an error message or null. */
  function updateProfile(patch: Pick<Account, 'name' | 'phone' | 'area' | 'shop'>): string | null {
    if (!account) return 'Sign in first.';
    const next: Account = { ...account, ...patch, name: patch.name.trim(), phone: patch.phone?.trim() || undefined, area: patch.area?.trim() || undefined };
    const problem = accountError(next);
    if (problem) return problem;
    try {
      localStorage.setItem(KEYS.accounts, JSON.stringify([...savedAccounts().filter(a => a.email !== next.email), next]));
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

  /** Sells from the earliest-expiring batch first; refuses to take stock below zero. */
  function recordSale(productId: string, qty: number): string | null {
    if (!Number.isInteger(qty) || qty < 1) return 'Enter a whole quantity of 1 or more.';
    if (qty > stockOf(productId)) return `Only ${stockOf(productId)} in stock.`;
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
    setSalesLog(l => [{ id: `S-${1049 + l.length}`, time: 'Just now', items: `${name} ×${qty}`, amount: revenue, method: 'Cash' }, ...l]);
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
      const saved: unknown = JSON.parse(offersRaw || '{}');
      if (saved && typeof saved === 'object') for (const [id, v] of Object.entries(saved as Record<string, OfferState>)) {
        const o = { draft: isDiscount(v?.draft) ? v.draft : undefined, published: isDiscount(v?.published) ? v.published : undefined };
        if (o.draft !== undefined || o.published !== undefined) out[id] = o;
      }
    } catch { /* corrupt storage reads as no offers */ }
    return out;
  }, [offersRaw]);
  const [offersFallback, setOffersFallback] = useState<Offers | null>(null);
  function saveOffer(batchId: string, state: OfferState) {
    const next = { ...(offersFallback ?? offers), [batchId]: state };
    try { localStorage.setItem(KEYS.offers, JSON.stringify(next)); setOffersFallback(null); emit(); } catch { setOffersFallback(next); }
  }

  // StockBridge requests (localStorage, per account).
  const reqKey = KEYS.requests + (account?.email ?? 'none');
  const reqRaw = useSyncExternalStore(subscribe, snapshot('local', reqKey), () => '');
  const requests: StockRequest[] = useMemo(() => {
    try {
      const d: unknown = JSON.parse(reqRaw || '[]');
      return Array.isArray(d) ? d.filter((r): r is StockRequest => r && typeof r.id === 'string' && typeof r.productName === 'string' && typeof r.quantity === 'number' && (r.status === 'open' || r.status === 'cancelled')) : [];
    } catch { return []; }
  }, [reqRaw]);
  function saveRequests(next: StockRequest[]) { try { localStorage.setItem(reqKey, JSON.stringify(next)); emit(); return true; } catch { return false; } }
  const addRequest = (productName: string, unit: string, quantity: number) => saveRequests([{ id: crypto.randomUUID?.() ?? String(Date.now()), productName, unit, quantity, status: 'open' }, ...requests]);
  const cancelRequest = (id: string) => saveRequests(requests.map(r => r.id === id ? { ...r, status: 'cancelled' } : r));

  // Recovery actions drafted in this session (memory).
  const [drafts, setDrafts] = useState<Record<string, true>>({});
  const draft = (key: string) => setDrafts(d => ({ ...d, [key]: true }));

  const [purchaseDrafts, updatePurchases] = useDraftList(`shodai.v2.purchases.${account?.email ?? 'none'}`, isPurchaseDraft);
  const [transferDrafts, updateTransfers] = useDraftList(`shodai.v2.transfers.${account?.email ?? 'none'}`, isTransferDraft);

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

  // Smart Baki (memory).
  const [ledger, setLedger] = useState<LedgerAccount[]>(seedLedger);
  /** Records a repayment; never takes a balance below zero. */
  const recordPayment = (id: string, amount: number) => setLedger(l => l.map(a => {
    if (a.id !== id) return a;
    const balance = Math.max(0, a.balance - amount);
    return { ...a, balance, due: balance === 0 ? '—' : a.due, lastPayment: '2026-12-05' };
  }));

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

  // UI.
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4500); return () => clearTimeout(t); }, [toast]);
  const { language: lang, change: setLang } = useLanguage();
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotPrompt, setCopilotPrompt] = useState<string | null>(null);
  const askCopilot = (prompt?: string) => { setCopilotOpen(true); setCopilotPrompt(prompt ?? null); };

  return {
    ready, account, signIn, register, updateProfile, signOut, shopProfiles,
    products, batches, stockOf, recordSale, addProduct, addStock, salesToday, salesLog,
    offers: offersFallback ?? offers, saveOffer,
    requests, addRequest, cancelRequest,
    drafts, draft, purchaseDrafts, savePurchase, removePurchase, transferDrafts, saveTransfer, removeTransfer,
    ledger, recordPayment,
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
