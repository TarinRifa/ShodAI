// Every record here is fictional sample data for the Round 1 static demo.
// No shop, supplier, person, price or forecast is real.
import type { Account, Batch, KnowledgeDoc, LedgerAccount, NearbyRequest, Planning, Product, RescueDeal, Sale, Shop, Supplier } from './types';
import { areaCenters, distanceKm, matchArea, searchRadiusKm, shopLocations } from './locations';

/** Fixed business day so the demo is repeatable. 5 Dec 2026 is a Saturday. */
export const DEMO_TODAY = '2026-12-05';
export const DEMO_PASSWORD = 'ShodAIDemo!';
export const OWN_SHOP_ID = 'nabil';
/** Area suggestions for sign-up; any area can be typed. */
export const dhakaAreas = ['Mohammadpur', 'Dhanmondi', 'Lalmatia', 'Shyamoli', 'Adabor', 'Mirpur', 'Farmgate', 'Tejgaon', 'Banani', 'Gulshan', 'Uttara', 'Old Dhaka'];

export const sampleAccounts: Record<'retailer' | 'customer', Account> = {
  retailer: {
    name: 'Nabil Ahmed', email: 'nabil@shodai.local', role: 'retailer', phone: '01700-000101', area: 'Mohammadpur',
    shop: { name: 'Nabil Store', type: 'Grocery', area: 'Mohammadpur', address: 'House 12, Road 3, Block C, Mohammadpur, Dhaka 1207', hours: '7 am – 11 pm', licence: '' },
  },
  customer: { name: 'Sadia Rahman', email: 'sadia@shodai.local', role: 'customer', phone: '01800-000202', area: 'Mohammadpur' },
};

export const suppliers: Supplier[] = [
  { id: 'meadow', name: 'Meadow Dairy', returnPolicy: 'Sealed UHT milk packs may be returned within 7 days of delivery while at least 48 hours of shelf life remain. Full cost credited.', returnCovers: ['milk'], returnCredit: 1 },
  { id: 'morning', name: 'Morning Bake', returnPolicy: 'Unsold sliced bread is collected on the next delivery day for 50% credit.', returnCovers: ['bread'], returnCredit: 0.5 },
  { id: 'harvest', name: 'Harvest Line Distributors', returnPolicy: null, returnCovers: [], returnCredit: 0 },
  { id: 'greenfield', name: 'Greenfield Produce', returnPolicy: null, returnCovers: [], returnCredit: 0 },
];

export const products: Product[] = [
  { id: 'rice', name: 'Miniket rice', nameBn: 'চাল', pack: '5 kg', unit: 'bag', category: 'Staples', supplierId: 'harvest' },
  { id: 'dal', name: 'Masoor dal', nameBn: 'মসুর ডাল', pack: '1 kg', unit: 'pack', category: 'Staples', supplierId: 'harvest' },
  { id: 'oil', name: 'Soybean oil', nameBn: 'সয়াবিন তেল', pack: '1 L', unit: 'bottle', category: 'Staples', supplierId: 'harvest' },
  { id: 'condensed', name: 'Condensed milk', nameBn: 'কনডেন্সড মিল্ক', pack: '397 g', unit: 'can', category: 'Staples', supplierId: 'harvest' },
  { id: 'milk', name: 'UHT milk', nameBn: 'দুধ', pack: '1 L', unit: 'pack', category: 'Dairy & eggs', supplierId: 'meadow' },
  { id: 'doi', name: 'Sweet yogurt', nameBn: 'মিষ্টি দই', pack: '500 g', unit: 'cup', category: 'Dairy & eggs', supplierId: 'meadow' },
  { id: 'eggs', name: 'Farm eggs', nameBn: 'ডিম', pack: '12 pcs', unit: 'dozen', category: 'Dairy & eggs', supplierId: 'greenfield' },
  { id: 'bread', name: 'Sliced bread', nameBn: 'পাউরুটি', pack: '400 g', unit: 'loaf', category: 'Bakery & snacks', supplierId: 'morning' },
  { id: 'biscuit', name: 'Butter biscuits', nameBn: 'বিস্কুট', pack: '250 g', unit: 'pack', category: 'Bakery & snacks', supplierId: 'morning' },
  { id: 'tomato', name: 'Tomatoes', nameBn: 'টমেটো', pack: '1 kg', unit: 'kg', category: 'Vegetables', supplierId: 'greenfield' },
  { id: 'potato', name: 'Potatoes', nameBn: 'আলু', pack: '1 kg', unit: 'kg', category: 'Vegetables', supplierId: 'greenfield' },
  { id: 'onion', name: 'Onions', nameBn: 'পেঁয়াজ', pack: '1 kg', unit: 'kg', category: 'Vegetables', supplierId: 'greenfield' },
  { id: 'chili', name: 'Green chillies', nameBn: 'কাঁচা মরিচ', pack: '250 g', unit: 'pack', category: 'Vegetables', supplierId: 'greenfield' },
  { id: 'banana', name: 'Sagor bananas', nameBn: 'সাগর কলা', pack: '12 pcs', unit: 'dozen', category: 'Fruit', supplierId: 'greenfield' },
  { id: 'tea', name: 'Tea leaves', nameBn: 'চা পাতা', pack: '400 g', unit: 'pack', category: 'Drinks', supplierId: 'harvest' },
  { id: 'juice', name: 'Mango drink', nameBn: 'আমের জুস', pack: '250 ml', unit: 'pack', category: 'Drinks', supplierId: 'harvest' },
];

// The condensed-milk batch reproduces the brief's worked scenario: 100 units, cost 80, price 120,
// 10 days left and 40 expected sales, so 60 units are at risk.
export const batches: Batch[] = [
  { id: 'b-rice', productId: 'rice', qty: 22, costPrice: 350, price: 385, receivedOn: '2026-11-20', expiresOn: '2027-06-01', expectedSalesBeforeExpiry: 22 },
  { id: 'b-dal', productId: 'dal', qty: 30, costPrice: 118, price: 135, receivedOn: '2026-11-22', expiresOn: '2027-03-10', expectedSalesBeforeExpiry: 30 },
  { id: 'b-oil', productId: 'oil', qty: 9, costPrice: 160, price: 178, receivedOn: '2026-11-25', expiresOn: '2027-05-15', expectedSalesBeforeExpiry: 9 },
  { id: 'b-condensed', productId: 'condensed', qty: 100, costPrice: 80, price: 120, receivedOn: '2026-10-30', expiresOn: '2026-12-15', expectedSalesBeforeExpiry: 40 },
  { id: 'b-milk-1', productId: 'milk', qty: 18, costPrice: 82, price: 100, receivedOn: '2026-12-02', expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 6 },
  { id: 'b-milk-2', productId: 'milk', qty: 24, costPrice: 82, price: 100, receivedOn: '2026-12-04', expiresOn: '2026-12-19', expectedSalesBeforeExpiry: 24 },
  { id: 'b-doi', productId: 'doi', qty: 14, costPrice: 95, price: 120, receivedOn: '2026-12-01', expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 5 },
  { id: 'b-eggs', productId: 'eggs', qty: 11, costPrice: 135, price: 150, receivedOn: '2026-12-03', expiresOn: '2026-12-18', expectedSalesBeforeExpiry: 11 },
  { id: 'b-bread', productId: 'bread', qty: 16, costPrice: 50, price: 65, receivedOn: '2026-12-03', expiresOn: '2026-12-06', expectedSalesBeforeExpiry: 7 },
  { id: 'b-biscuit', productId: 'biscuit', qty: 40, costPrice: 32, price: 45, receivedOn: '2026-11-15', expiresOn: '2026-12-14', expectedSalesBeforeExpiry: 22 },
  { id: 'b-tomato', productId: 'tomato', qty: 15, costPrice: 60, price: 80, receivedOn: '2026-12-04', expiresOn: '2026-12-08', expectedSalesBeforeExpiry: 9 },
  { id: 'b-potato', productId: 'potato', qty: 60, costPrice: 32, price: 40, receivedOn: '2026-12-01', expiresOn: '2026-12-30', expectedSalesBeforeExpiry: 60 },
  { id: 'b-onion', productId: 'onion', qty: 38, costPrice: 78, price: 95, receivedOn: '2026-12-01', expiresOn: '2026-12-26', expectedSalesBeforeExpiry: 38 },
  { id: 'b-chili', productId: 'chili', qty: 12, costPrice: 25, price: 35, receivedOn: '2026-12-04', expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 10 },
  { id: 'b-banana', productId: 'banana', qty: 10, costPrice: 100, price: 130, receivedOn: '2026-12-03', expiresOn: '2026-12-08', expectedSalesBeforeExpiry: 7 },
  { id: 'b-tea', productId: 'tea', qty: 20, costPrice: 200, price: 230, receivedOn: '2026-11-10', expiresOn: '2027-08-01', expectedSalesBeforeExpiry: 20 },
  { id: 'b-juice', productId: 'juice', qty: 48, costPrice: 22, price: 30, receivedOn: '2026-11-18', expiresOn: '2026-12-20', expectedSalesBeforeExpiry: 30 },
];

/** Sample planning inputs for StockMind. Forecasts are hand-written examples, not model output. */
export const planning: Planning[] = [
  { productId: 'oil', forecast: [3, 3, 4, 4, 3, 6, 5, 3, 3, 4, 4, 3, 6, 5], leadTimeDays: 3, safetyStock: 4 },
  { productId: 'eggs', forecast: [2, 2, 3, 2, 3, 4, 4, 2, 2, 3, 2, 3, 4, 4], leadTimeDays: 2, safetyStock: 3 },
  { productId: 'milk', forecast: [5, 6, 6, 5, 7, 9, 8, 5, 6, 6, 5, 7, 9, 8], leadTimeDays: 1, safetyStock: 6 },
  { productId: 'rice', forecast: [2, 2, 3, 2, 2, 4, 3, 2, 2, 3, 2, 2, 4, 3], leadTimeDays: 4, safetyStock: 4 },
  { productId: 'onion', forecast: [4, 5, 5, 4, 5, 7, 6, 4, 5, 5, 4, 5, 7, 6], leadTimeDays: 2, safetyStock: 5 },
  { productId: 'dal', forecast: [2, 3, 3, 2, 3, 4, 4, 2, 3, 3, 2, 3, 4, 4], leadTimeDays: 4, safetyStock: 4 },
];

export const shops: Shop[] = [
  { id: OWN_SHOP_ID, name: 'Nabil Store', area: 'Mohammadpur', distanceKm: 0.3, hours: '7 am – 11 pm', x: 46, y: 52 },
  { id: 'shapla', name: 'Shapla Store', area: 'Tajmahal Road', distanceKm: 0.6, hours: '8 am – 10 pm', x: 70, y: 30 },
  { id: 'karim', name: 'Karim Traders', area: 'Town Hall', distanceKm: 0.9, hours: '9 am – 11 pm', x: 24, y: 28 },
  { id: 'bhaibhai', name: 'Bhai Bhai Store', area: 'Asad Avenue', distanceKm: 1.2, hours: '8 am – 10 pm', x: 76, y: 74 },
];

/** Sample shelf prices per shop for the customer comparison. null = not stocked. */
export const shopPrices: Record<string, Record<string, number | null>> = {
  rice: { nabil: 385, shapla: 375, karim: 390, bhaibhai: 380 },
  dal: { nabil: 135, shapla: 140, karim: 130, bhaibhai: 138 },
  oil: { nabil: 178, shapla: 180, karim: 176, bhaibhai: null },
  condensed: { nabil: 120, shapla: 125, karim: null, bhaibhai: 122 },
  milk: { nabil: 100, shapla: 105, karim: 102, bhaibhai: 98 },
  doi: { nabil: 120, shapla: null, karim: 125, bhaibhai: 115 },
  eggs: { nabil: 150, shapla: 145, karim: 155, bhaibhai: 148 },
  bread: { nabil: 65, shapla: 65, karim: 70, bhaibhai: 60 },
  biscuit: { nabil: 45, shapla: 48, karim: 45, bhaibhai: 50 },
  tomato: { nabil: 80, shapla: 75, karim: 85, bhaibhai: 78 },
  potato: { nabil: 40, shapla: 38, karim: 42, bhaibhai: 40 },
  onion: { nabil: 95, shapla: 98, karim: 92, bhaibhai: 96 },
  chili: { nabil: 35, shapla: 30, karim: 35, bhaibhai: null },
  banana: { nabil: 130, shapla: 125, karim: 135, bhaibhai: 128 },
  tea: { nabil: 230, shapla: 235, karim: 225, bhaibhai: 232 },
  juice: { nabil: 30, shapla: 30, karim: 32, bhaibhai: 28 },
};

export const nearbyRequests: NearbyRequest[] = [
  { id: 'nr-1', shopId: 'shapla', productId: 'condensed', quantity: 30 },
  { id: 'nr-2', shopId: 'karim', productId: 'milk', quantity: 8 },
  { id: 'nr-3', shopId: 'bhaibhai', productId: 'biscuit', quantity: 15 },
  { id: 'nr-4', shopId: 'karim', productId: 'juice', quantity: 12 },
];

export function requestsNearShop(account: Account | null) {
  const profile = account?.shop;
  const area = matchArea(profile?.area);
  const origin = profile?.location ?? (area && areaCenters[area]);
  if (!origin) return [];
  return nearbyRequests.flatMap(request => {
    const shop = shops.find(item => item.id === request.shopId);
    const location = shopLocations[request.shopId];
    if (!shop || !location) return [];
    const distance = distanceKm(origin, location);
    return distance <= searchRadiusKm ? [{ ...request, shop, distance }] : [];
  }).sort((first, second) => first.distance - second.distance);
}

/** Sample rescue offers from other fictional shops, shown to customers beside the retailer's own published deals. */
export const otherDeals: RescueDeal[] = [
  { id: 'd-1', kind: 'freshdeal', productId: 'banana', shopId: 'shapla', price: 95, regular: 125, qty: 6, note: 'Ripe today, best eaten within 2 days', expiresOn: '2026-12-07' },
  { id: 'd-2', kind: 'cancelled-order', productId: 'doi', shopId: 'karim', price: 90, regular: 125, qty: 2, note: 'Cancelled order, sealed and kept chilled. Pick up by 9 pm', expiresOn: '2026-12-07' },
  { id: 'd-3', kind: 'cancelled-order', productId: 'rice', shopId: 'bhaibhai', price: 350, regular: 380, qty: 1, note: 'Cancelled order, unopened bag. Pick up today', expiresOn: '2027-05-20' },
];

export const salesByDay = [
  { day: 'Sun', date: '29 Nov', amount: 14200 },
  { day: 'Mon', date: '30 Nov', amount: 15800 },
  { day: 'Tue', date: '1 Dec', amount: 13900 },
  { day: 'Wed', date: '2 Dec', amount: 16400 },
  { day: 'Thu', date: '3 Dec', amount: 18900 },
  { day: 'Fri', date: '4 Dec', amount: 22300 },
  { day: 'Sat', date: '5 Dec', amount: 9650 },
];

export const todaysSales: Sale[] = [
  { id: 'S-1048', time: '2:10 pm', items: 'Rice 5 kg, soybean oil', amount: 563, method: 'bKash' },
  { id: 'S-1047', time: '1:42 pm', items: 'Milk ×2, sliced bread', amount: 265, method: 'Cash' },
  { id: 'S-1046', time: '12:15 pm', items: 'Eggs, onions 2 kg, chillies', amount: 375, method: 'Cash' },
  { id: 'S-1045', time: '11:30 am', items: 'Tea leaves, biscuits ×3', amount: 365, method: 'Nagad' },
  { id: 'S-1044', time: '10:05 am', items: 'Weekly groceries (11 items)', amount: 1840, method: 'bKash' },
];

export const ledger: LedgerAccount[] = [
  { id: 'l-1', name: 'Rahim Uddin', phone: '017•• ••• 214', balance: 2450, due: '2026-12-08', lastPayment: '2026-11-28' },
  { id: 'l-2', name: 'Nusrat Jahan', phone: '018•• ••• 590', balance: 1280, due: '2026-12-10', lastPayment: '2026-12-01' },
  { id: 'l-3', name: 'Kamal Hossain', phone: '019•• ••• 033', balance: 3800, due: '2026-11-28', lastPayment: '2026-11-02' },
  { id: 'l-4', name: 'Farhana Akter', phone: '016•• ••• 871', balance: 950, due: '2026-12-12', lastPayment: '2026-12-03' },
  { id: 'l-5', name: 'Shafiq Mia', phone: '015•• ••• 406', balance: 0, due: '—', lastPayment: '2026-12-04' },
];

export const knowledgeDocs: KnowledgeDoc[] = [
  { id: 'k-1', title: 'Meadow Dairy trade terms 2026', supplierId: 'meadow', page: 2, excerpt: 'Sealed UHT milk packs may be returned within 7 days of delivery while at least 48 hours of shelf life remain.' },
  { id: 'k-2', title: 'Morning Bake delivery agreement', supplierId: 'morning', page: 1, excerpt: 'Unsold sliced bread is collected on the next delivery day for 50% credit. Biscuits are not returnable.' },
  { id: 'k-3', title: 'Harvest Line catalogue, Nov 2026', supplierId: 'harvest', page: 14, excerpt: 'Canned and packaged goods are sold on final terms. No return clause is listed.' },
  { id: 'k-4', title: 'Shop storage guide (team notes)', supplierId: null, page: 3, excerpt: 'Keep yogurt and opened milk chilled. Shelve earlier expiry dates in front: first expiring, first out.' },
];
