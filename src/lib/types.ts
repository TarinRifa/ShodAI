// Domain types follow the conceptual data model in the project brief (§06).
// They are the contract the FastAPI backend is planned to return after Dec 11;
// today every value comes from src/lib/mock-data.ts. Money is whole BDT.

export type Role = 'retailer' | 'customer';
export const shopTypes = ['Grocery', 'Pharmacy', 'Super shop', 'General store'] as const;
export type ShopType = (typeof shopTypes)[number];
/** What a shop owner registers about their shop; the backend's `shops` row. */
export type Coordinates = { lat: number; lng: number };
export type ShopProfile = { name: string; type: ShopType; area: string; address: string; hours: string; licence: string; location?: Coordinates };
export type Account = { name: string; email: string; role: Role; phone?: string; area?: string; shop?: ShopProfile };

export type Category = 'Staples' | 'Dairy & eggs' | 'Bakery & snacks' | 'Vegetables' | 'Fruit' | 'Drinks';

export type Supplier = {
  id: string;
  name: string;
  /** Return terms from an authorised supplier document; null means no policy on file. */
  returnPolicy: string | null;
  returnCovers: string[]; // product ids the policy applies to
  returnCredit: number; // share of cost price credited back, 0–1
};

export type KnowledgeDoc = { id: string; title: string; supplierId: string | null; page: number; excerpt: string };

export type Product = {
  photo?: string;
  id: string;
  name: string;
  nameBn: string;
  pack: string; // e.g. "1 L", "5 kg"
  unit: string; // what one counted item is: "pack", "bag", "dozen"
  category: Category;
  supplierId: string;
};

/** One delivery of a product at our shop. The same product can hold batches with different expiry dates. */
export type Batch = {
  id: string;
  productId: string;
  qty: number;
  costPrice: number;
  price: number;
  receivedOn: string; // ISO date
  expiresOn: string; // ISO date
  /** Units the sample forecast expects to sell before this batch expires (allocated earliest-expiry first). */
  expectedSalesBeforeExpiry: number;
};

export type Planning = {
  productId: string;
  forecast: number[]; // sample daily demand, next 14 days
  leadTimeDays: number;
  safetyStock: number;
};

export type Shop = { id: string; name: string; area: string; distanceKm: number; hours: string; x: number; y: number };

export type OfferState = { draft?: number; published?: number }; // discount percentages
export type Offers = Record<string, OfferState>; // keyed by batch id

export type StockRequest = { id: string; productName: string; unit: string; quantity: number; status: 'open' | 'cancelled' };

export type NearbyRequest = { id: string; shopId: string; productId: string; quantity: number };
export type PurchaseDraft = { productId: string; quantity: number; unitCost: number };
export type TransferDraft = { id: string; batchId: string; shopId: string; productName: string; quantity: number; unitPrice: number };

export type LedgerAccount = { id: string; name: string; phone: string; balance: number; due: string; lastPayment: string };

export type Sale = { id: string; time: string; items: string; amount: number; method: 'Cash' | 'bKash' | 'Nagad' };

export type RescueDeal = { id: string; kind: 'freshdeal' | 'cancelled-order'; productId: string; shopId: string; price: number; regular: number; qty: number; note: string; expiresOn: string };
