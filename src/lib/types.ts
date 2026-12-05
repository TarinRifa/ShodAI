// Domain types follow the conceptual data model in the project brief (§06).
// They are the contract the FastAPI backend is planned to return after Dec 11;
// today every value comes from src/lib/mock-data.ts. Money is whole BDT.

export type Role = 'retailer' | 'customer' | 'rider';
export const shopTypes = ['Grocery', 'Pharmacy', 'Super shop', 'General store'] as const;
export type ShopType = (typeof shopTypes)[number];
/** What a shop owner registers about their shop; the backend's `shops` row. */
export type Coordinates = { lat: number; lng: number };
export type ShopProfile = { name: string; type: ShopType; area: string; address: string; hours: string; licence: string; location?: Coordinates };
/** `from` is the sample account's email when a sample account moved to a new email, so it is still the same account. */
export type Account = { name: string; email: string; role: Role; phone?: string; area?: string; shop?: ShopProfile; rider?: RiderProfile; from?: string };

export const vehicleTypes = ['Bicycle', 'Motorbike', 'Electric scooter', 'Rickshaw van'] as const;
export type VehicleType = (typeof vehicleTypes)[number];
/** What a rider registers: national ID and the vehicle they deliver on. */
export type RiderProfile = { nid: string; vehicle: VehicleType; plate?: string };

/** A point on the sample neighbourhood map (0–100 on both axes). */
export type MapPoint = { x: number; y: number };
/** A rider other people see when tracking. `id` is the rider's account email. */
export type Rider = { id: string; name: string; phone: string; vehicle: VehicleType; plate?: string; rating: number; trips: number; base: MapPoint };
/** One end of a delivery. */
export type Stop = MapPoint & { name: string; address: string; phone?: string };
/**
 * A delivery job, shared by the shop, the rider and whoever is waiting for it.
 * new: ShodAI is finding the nearest free rider · assigned: that rider was asked, not yet accepted ·
 * heading: rider accepted and is riding to the shop · picked: collected, on the way · delivered.
 */
export type DeliveryStatus = 'new' | 'assigned' | 'heading' | 'picked' | 'delivered' | 'cancelled';
export type Delivery = {
  id: string;
  code: string;
  kind: 'order' | 'transfer';
  /** The shop that sends the goods. */
  shopId: string;
  from: Stop;
  to: Stop;
  items: { name: string; qty: number }[];
  amount: number;
  fee: number;
  payment: string;
  /** Cash the rider collects at the door; 0 when paid already. */
  collect: number;
  customerEmail?: string;
  /** For a StockBridge transfer: the request it fills and the shop that asked. */
  requestId?: string;
  requesterShopId?: string;
  coldChain?: boolean;
  riderId?: string;
  riderStart?: MapPoint;
  /** Street distance from the rider to the shop when ShodAI matched them. */
  matchKm?: number;
  declinedBy: string[];
  /** Riders who did not answer in time; the job moved on to the next nearest. */
  missedBy?: string[];
  status: DeliveryStatus;
  otp: string;
  createdAt: number;
  assignedAt?: number;
  acceptedAt?: number;
  pickedAt?: number;
  deliveredAt?: number;
};

export const categories = [
  'Staples', 'Spices & sauces', 'Meat & fish', 'Dairy & eggs', 'Bakery & snacks', 'Frozen', 'Vegetables', 'Fruit', 'Drinks',
  'Baby care', 'Personal care', 'Cleaning', 'Pet care', 'Kitchen & home', 'Stationery & toys',
] as const;
export type Category = (typeof categories)[number];

/** A supplier as the shop owner entered it: what they deliver and the return terms of the shop's own agreement. Kept per shop. */
export type Supplier = {
  id: string;
  name: string;
  /** Product ids this supplier delivers to the shop. */
  products: string[];
  /** The return terms in the agreement's words; null means the supplier takes nothing back. */
  returnPolicy: string | null;
  /** Products the terms cover, each with the fewest days of shelf life a batch must have left to go back (null = no limit). */
  returnCutoffs: Record<string, number | null>;
  returnCredit: number; // share of cost price credited back, 0–1 (1 = replaced with fresh stock)
  /** Where the terms come from, such as a document and page, or what the sales rep said. */
  source?: string;
  /** File name of an agreement the owner attached. */
  attachment?: string;
};

export type KnowledgeDoc = { id: string; title: string; page: number; excerpt: string };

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
  /** Units this shop sold a day at 0, 5, 10, 15, 20 and 25% off in past markdowns of the product. */
  salesPerDay?: number[];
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

/** A request we sent. `accepted` carries the helper shop, the units it will send and its price per unit. */
export type StockRequest = { id: string; productName: string; unit: string; quantity: number; status: 'open' | 'cancelled' | 'accepted' | 'declined'; shopId?: string; acceptedQty?: number; unitPrice?: number };

/** A request from a nearby shop; `declined` means we turned it down. */
export type NearbyRequest = { id: string; shopId: string; productId: string; quantity: number; status?: 'declined' };
export type PurchaseDraft = { productId: string; quantity: number; unitCost: number };
export type TransferDraft = { id: string; batchId: string; shopId: string; productName: string; quantity: number; unitPrice: number };

/** One line of a customer's khata: goods taken on baki, or money paid back. */
export type LedgerEntry = { date: string; kind: 'baki' | 'paid'; amount: number; note?: string };
/** `due` and `lastPayment` are ISO dates, or '—' when there is none. History is newest first. */
export type LedgerAccount = { id: string; name: string; phone: string; balance: number; due: string; lastPayment: string; history: LedgerEntry[] };

export type Sale = { id: string; time: string; items: string; amount: number; method: PaymentMethod };
export const paymentMethods = ['Cash', 'bKash', 'Nagad', 'Baki'] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export type RescueDeal = { id: string; kind: 'freshdeal' | 'cancelled-order'; productId: string; shopId: string; price: number; regular: number; qty: number; note: string; expiresOn: string };
