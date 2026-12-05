// Example data for the Round 1 static build. Shelf prices follow Chaldal and Shwapno listings on 5 Dec 2026.
// Cost prices use reported retail margins where a study gives one (oil, rice, eggs, onions) and estimates elsewhere.
// Shops, suppliers, people, sales history and forecasts are made up. Supplier returns follow the common practice:
// bakeries take back unsold bread and biscuits on the next delivery; packaged, shelf-stable and frozen processed goods
// go back unopened while enough shelf life is left for the supplier to resell them: the longer the shelf life, the
// earlier the cutoff (about 10–20% of it). Fresh produce, meat, fish and fresh dairy do not go back.
import { NO_EXPIRY } from './logic';
import type { Account, Batch, Rider, Category, KnowledgeDoc, LedgerAccount, NearbyRequest, Offers, Planning, Product, RescueDeal, Sale, Shop, StockRequest, Supplier, TransferDraft } from './types';
import { areaCenters, distanceKm, matchArea, searchRadiusKm, shopLocations } from './locations';

/** Fixed business day so the demo is repeatable. 5 Dec 2026 is a Saturday. */
export const DEMO_TODAY = '2026-12-05';
export const DEMO_PASSWORD = 'ShodAIDemo!';
export const OWN_SHOP_ID = 'nabil';
/** Area suggestions for sign-up; any area can be typed. */
export const dhakaAreas = ['Mohammadpur', 'Dhanmondi', 'Lalmatia', 'Shyamoli', 'Adabor', 'Mirpur', 'Farmgate', 'Tejgaon', 'Banani', 'Gulshan', 'Uttara', 'Old Dhaka'];

export const sampleAccounts: Record<'retailer' | 'customer' | 'rider', Account> = {
  retailer: {
    name: 'Nabil Ahmed', email: 'nabil@shodai.local', role: 'retailer', phone: '01700-000101', area: 'Mohammadpur',
    shop: { name: 'Nabil Store', type: 'Grocery', area: 'Mohammadpur', address: 'House 12, Road 3, Block C, Mohammadpur, Dhaka 1207', hours: '7 am – 11 pm', licence: 'TRAD/DNCC/045812/2026' },
  },
  customer: { name: 'Sadia Rahman', email: 'sadia@shodai.local', role: 'customer', phone: '01800-000202', area: 'Mohammadpur' },
  rider: { name: 'Rafiq Hasan', email: 'rafiq@shodai.local', role: 'rider', phone: '01900-000303', area: 'Mohammadpur', rider: { nid: '1993261547', vehicle: 'Motorbike', plate: 'Dhaka Metro-HA 12-3456' } },
};

/** Riders around Mohammadpur. Rafiq is the quick-access rider; the others are simulated and answer requests by themselves. */
export const seedRiders: Rider[] = [
  { id: 'rafiq@shodai.local', name: 'Rafiq Hasan', phone: '01900-000303', vehicle: 'Motorbike', plate: 'Dhaka Metro-HA 12-3456', rating: 4.9, trips: 312, base: { x: 54, y: 64 } },
  { id: 'jamal@shodai.local', name: 'Jamal Uddin', phone: '01900-000404', vehicle: 'Bicycle', rating: 4.7, trips: 128, base: { x: 33, y: 38 } },
  { id: 'sumon@shodai.local', name: 'Sumon Mia', phone: '01900-000505', vehicle: 'Motorbike', plate: 'Dhaka Metro-LA 21-7788', rating: 4.8, trips: 540, base: { x: 16, y: 20 } },
  { id: 'tania@shodai.local', name: 'Tania Akter', phone: '01900-000606', vehicle: 'Electric scooter', rating: 4.9, trips: 207, base: { x: 82, y: 46 } },
];
/** Who is online before any rider changes it in this browser. */
export const seedRidersOnline: Record<string, boolean> = { 'rafiq@shodai.local': true, 'jamal@shodai.local': true, 'sumon@shodai.local': true, 'tania@shodai.local': false };
/** Where the sample shopper lives on the neighbourhood map. */
export const SHOPPER_HOME = { x: 20, y: 84, address: 'Flat 4B, House 21, Road 6, Block D, Mohammadpur' };



/**
 * The wider supershop range: one real product per Shwapno category (shelf prices read from shwapno.com on 5 Dec 2026,
 * regular price where an item was on sale). Brands are left out of the names. Costs use the category margin below.
 * [id, name, Bangla name, pack, unit, category, shelf price]
 */
const range: [string, string, string, string, string, Category, number][] = [
  ['chicken', 'Broiler chicken leg', 'মুরগির রান', '1 kg', 'kg', 'Meat & fish', 450],
  ['beef', 'Beef, boneless', 'গরুর মাংস', '1 kg', 'kg', 'Meat & fish', 1250],
  ['mutton', 'Mutton', 'খাসির মাংস', '1 kg', 'kg', 'Meat & fish', 1170],
  ['duck', 'Duck meat', 'হাঁসের মাংস', '1 kg', 'kg', 'Meat & fish', 790],
  ['hilsa', 'Hilsa, 400–499 g', 'ইলিশ মাছ', '1 pc', 'piece', 'Meat & fish', 780],
  ['pomfret', 'Pomfret', 'রূপচাঁদা মাছ', '1 kg', 'kg', 'Meat & fish', 1150],
  ['cauliflower', 'Cauliflower', 'ফুলকপি', '1 pc', 'piece', 'Vegetables', 55],
  ['cabbage', 'Cabbage', 'বাঁধাকপি', '1 pc', 'piece', 'Vegetables', 50],
  ['cucumber', 'Cucumber', 'শসা', '1 kg', 'kg', 'Vegetables', 70],
  ['beans', 'Flat beans', 'শিম', '1 kg', 'kg', 'Vegetables', 100],
  ['garlic', 'Garlic', 'রসুন', '1 kg', 'kg', 'Vegetables', 135],
  ['ginger', 'Ginger', 'আদা', '1 kg', 'kg', 'Vegetables', 135],
  ['pineapple', 'Pineapple', 'আনারস', '1 pc', 'piece', 'Fruit', 40],
  ['coconut', 'Coconut', 'নারকেল', '1 pc', 'piece', 'Fruit', 125],
  ['apple', 'Gala apples', 'আপেল', '1 kg', 'kg', 'Fruit', 445],
  ['dates', 'Maryam dates', 'খেজুর', '500 g', 'pack', 'Fruit', 860],
  ['butter', 'Butter', 'মাখন', '200 g', 'pack', 'Dairy & eggs', 290],
  ['ghee', 'Ghee', 'ঘি', '400 g', 'jar', 'Dairy & eggs', 825],
  ['cheese', 'Cheddar cheese slices', 'চেডার চিজ', '200 g', 'pack', 'Dairy & eggs', 580],
  ['tokdoi', 'Sour yogurt', 'টক দই', '500 g', 'cup', 'Dairy & eggs', 120],
  ['lassi', 'Lassi', 'লাচ্ছি', '200 ml', 'bottle', 'Dairy & eggs', 40],
  ['milk-powder', 'Full cream milk powder', 'গুঁড়া দুধ', '1 kg', 'pack', 'Dairy & eggs', 790],
  ['cream', 'Cooking cream', 'ক্রিম', '160 g', 'can', 'Dairy & eggs', 240],
  ['cake', 'Layer cake, 12 pcs', 'কেক', '360 g', 'box', 'Bakery & snacks', 360],
  ['bakorkhani', 'Bakorkhani', 'বাকরখানি', '400 g', 'pack', 'Bakery & snacks', 180],
  ['chanachur', 'Chanachur', 'চানাচুর', '300 g', 'pack', 'Bakery & snacks', 100],
  ['cashews', 'Cashew nuts', 'কাজু বাদাম', '100 g', 'pack', 'Bakery & snacks', 264],
  ['naru', 'Coconut naru', 'নারকেলের নাড়ু', '200 g', 'pack', 'Bakery & snacks', 175],
  ['noodles', 'Masala noodles, 8 pcs', 'নুডলস', '496 g', 'pack', 'Bakery & snacks', 190],
  ['pasta', 'Pasta', 'পাস্তা', '200 g', 'pack', 'Bakery & snacks', 120],
  ['soup', 'Chicken corn soup', 'স্যুপ', '24 g', 'pack', 'Bakery & snacks', 60],
  ['shemai', 'Lachha shemai', 'লাচ্ছা সেমাই', '200 g', 'pack', 'Bakery & snacks', 50],
  ['cornflakes', 'Corn flakes', 'কর্নফ্লেক্স', '275 g', 'box', 'Bakery & snacks', 480],
  ['oats', 'Oats', 'ওটস', '500 g', 'pack', 'Bakery & snacks', 350],
  ['jam', 'Mixed fruit jam', 'জ্যাম', '350 g', 'jar', 'Bakery & snacks', 150],
  ['jelly', 'Orange jelly', 'জেলি', '500 g', 'jar', 'Bakery & snacks', 185],
  ['chips', 'Potato chips', 'পটেটো চিপস', '56 g', 'pack', 'Bakery & snacks', 40],
  ['chocolate', 'Milk chocolate bar', 'চকলেট', '220 g', 'bar', 'Bakery & snacks', 200],
  ['candy', 'Coffee candy, 50 pcs', 'ক্যান্ডি', '50 pcs', 'pack', 'Bakery & snacks', 100],
  ['honey', 'Honey', 'মধু', '500 g', 'jar', 'Bakery & snacks', 550],
  ['paratha', 'Frozen paratha, 20 pcs', 'পরোটা', '1.3 kg', 'pack', 'Frozen', 340],
  ['singara', 'Vegetable singara', 'সিঙ্গারা', '300 g', 'pack', 'Frozen', 140],
  ['nuggets', 'Chicken nuggets', 'চিকেন নাগেটস', '250 g', 'pack', 'Frozen', 220],
  ['sausage', 'Chicken sausages', 'চিকেন সসেজ', '340 g', 'pack', 'Frozen', 275],
  ['fries', 'French fries', 'ফ্রেঞ্চ ফ্রাই', '500 g', 'pack', 'Frozen', 220],
  ['icecream', 'Chocolate cone ice cream', 'আইসক্রিম', '100 ml', 'cone', 'Frozen', 60],
  ['cola', 'Cola', 'কোলা', '1 L', 'bottle', 'Drinks', 90],
  ['water', 'Drinking water', 'খাবার পানি', '1.5 L', 'bottle', 'Drinks', 35],
  ['malt', 'Malted drink powder', 'মল্ট ড্রিংক', '500 g', 'jar', 'Drinks', 450],
  ['coffee', 'Instant coffee', 'কফি', '100 g', 'jar', 'Drinks', 475],
  ['greentea', 'Green tea, 50 bags', 'গ্রিন টি', '100 g', 'box', 'Drinks', 180],
  ['tang', 'Orange drink powder', 'অরেঞ্জ ড্রিংক পাউডার', '200 g', 'pack', 'Drinks', 200],
  ['nazirshail', 'Nazirshail rice', 'নাজিরশাইল চাল', '1 kg', 'kg', 'Staples', 88],
  ['moog', 'Moog dal', 'মুগ ডাল', '1 kg', 'kg', 'Staples', 170],
  ['chola', 'Kabuli chickpeas', 'কাবুলি ছোলা', '500 g', 'pack', 'Staples', 240],
  ['atta', 'Atta', 'আটা', '2 kg', 'pack', 'Staples', 140],
  ['maida', 'Maida', 'ময়দা', '1 kg', 'pack', 'Staples', 90],
  ['sugar', 'Sugar', 'চিনি', '1 kg', 'pack', 'Staples', 110],
  ['salt', 'Salt', 'লবণ', '1 kg', 'pack', 'Staples', 42],
  ['mustard-oil', 'Mustard oil', 'সরিষার তেল', '500 ml', 'bottle', 'Staples', 195],
  ['custard', 'Custard powder', 'কাস্টার্ড পাউডার', '200 g', 'pack', 'Staples', 265],
  ['turmeric', 'Turmeric powder', 'হলুদ গুঁড়া', '200 g', 'pack', 'Spices & sauces', 130],
  ['chilli-powder', 'Chilli powder', 'মরিচ গুঁড়া', '200 g', 'pack', 'Spices & sauces', 140],
  ['coriander', 'Coriander powder', 'ধনিয়া গুঁড়া', '200 g', 'pack', 'Spices & sauces', 110],
  ['cumin', 'Cumin seeds', 'জিরা', '100 g', 'pack', 'Spices & sauces', 129],
  ['cinnamon', 'Cinnamon', 'দারুচিনি', '100 g', 'pack', 'Spices & sauces', 104],
  ['biryani-masala', 'Biryani masala', 'বিরিয়ানি মসলা', '40 g', 'pack', 'Spices & sauces', 60],
  ['pickle', 'Mango pickle', 'আমের আচার', '400 g', 'jar', 'Spices & sauces', 200],
  ['ketchup', 'Tomato ketchup', 'টমেটো কেচাপ', '340 g', 'bottle', 'Spices & sauces', 130],
  ['chilli-sauce', 'Chilli sauce', 'চিলি সস', '340 g', 'bottle', 'Spices & sauces', 150],
  ['mayonnaise', 'Mayonnaise', 'মেয়োনিজ', '170 g', 'jar', 'Spices & sauces', 175],
  ['vanilla', 'Vanilla essence', 'ভ্যানিলা এসেন্স', '28 ml', 'bottle', 'Spices & sauces', 140],
  ['diapers', 'Baby pants diapers, M', 'ডায়াপার', '40 pcs', 'pack', 'Baby care', 900],
  ['baby-wipes', 'Baby wipes', 'বেবি ওয়াইপস', '120 pcs', 'pack', 'Baby care', 235],
  ['formula', 'Infant formula, stage 2', 'শিশুর গুঁড়া দুধ', '350 g', 'pack', 'Baby care', 700],
  ['body-wash', 'Body wash', 'বডি ওয়াশ', '245 ml', 'bottle', 'Personal care', 200],
  ['shampoo', 'Anti hair fall shampoo', 'শ্যাম্পু', '180 ml', 'bottle', 'Personal care', 270],
  ['toothpaste', 'Toothpaste', 'টুথপেস্ট', '100 ml', 'tube', 'Personal care', 200],
  ['hair-oil', 'Coconut hair oil', 'নারকেল তেল', '335 ml', 'bottle', 'Personal care', 350],
  ['handwash', 'Hand wash', 'হ্যান্ডওয়াশ', '200 ml', 'bottle', 'Personal care', 130],
  ['toilet-tissue', 'Toilet tissue', 'টয়লেট টিস্যু', '220 sheets', 'roll', 'Personal care', 40],
  ['napkins', 'Paper napkins', 'ন্যাপকিন', '100 pcs', 'pack', 'Personal care', 65],
  ['pads', 'Sanitary pads, XL', 'স্যানিটারি প্যাড', '15 pads', 'pack', 'Personal care', 499],
  ['body-spray', 'Body spray', 'বডি স্প্রে', '150 ml', 'can', 'Personal care', 450],
  ['detergent', 'Detergent powder', 'ডিটারজেন্ট পাউডার', '1 kg', 'pack', 'Cleaning', 250],
  ['laundry-soap', 'Laundry soap', 'কাপড় কাচার সাবান', '125 g', 'bar', 'Cleaning', 35],
  ['dish-liquid', 'Dishwashing liquid', 'ডিশওয়াশ লিকুইড', '500 ml', 'bottle', 'Cleaning', 150],
  ['dish-bar', 'Dishwashing bar', 'ডিশওয়াশ বার', '275 g', 'bar', 'Cleaning', 40],
  ['toilet-cleaner', 'Toilet cleaner', 'টয়লেট ক্লিনার', '1 L', 'bottle', 'Cleaning', 245],
  ['floor-cleaner', 'Floor cleaner', 'ফ্লোর ক্লিনার', '500 ml', 'bottle', 'Cleaning', 165],
  ['air-freshener', 'Air freshener', 'এয়ার ফ্রেশনার', '300 ml', 'can', 'Cleaning', 360],
  ['insect-spray', 'Insect spray', 'কীটনাশক স্প্রে', '475 ml', 'can', 'Cleaning', 450],
  ['garbage-bags', 'Garbage bags, 35 L', 'ময়লার ব্যাগ', '50 pcs', 'pack', 'Cleaning', 175],
  ['cat-food', 'Cat food in jelly', 'বিড়ালের খাবার', '400 g', 'can', 'Pet care', 365],
  ['frypan', 'Frying pan', 'ফ্রাইপ্যান', '24 cm', 'piece', 'Kitchen & home', 1175],
  ['lunch-box', 'Lunch box', 'লাঞ্চ বক্স', '900 ml', 'piece', 'Kitchen & home', 650],
  ['water-bottle', 'Water bottle', 'পানির বোতল', '1 pc', 'piece', 'Kitchen & home', 210],
  ['steel-bowl', 'Steel bowl', 'স্টিলের বাটি', '1 pc', 'piece', 'Kitchen & home', 246],
  ['dinner-plate', 'Dinner plate', 'ডিনার প্লেট', '1 pc', 'piece', 'Kitchen & home', 482],
  ['tablespoon', 'Table spoon', 'টেবিল চামচ', '1 pc', 'piece', 'Kitchen & home', 150],
  ['straws', 'Drinking straws', 'স্ট্র', '100 pcs', 'pack', 'Kitchen & home', 87],
  ['cling-wrap', 'Cling wrap', 'ক্লিং র‍্যাপ', '30 cm × 60 m', 'roll', 'Kitchen & home', 435],
  ['foil', 'Aluminium foil', 'অ্যালুমিনিয়াম ফয়েল', '25 sq ft', 'roll', 'Kitchen & home', 285],
  ['paper-plates', 'Disposable plates', 'ওয়ান-টাইম প্লেট', '10 pcs', 'pack', 'Kitchen & home', 65],
  ['bulb', 'LED bulb', 'এলইডি বাল্ব', '15 W', 'piece', 'Kitchen & home', 370],
  ['batteries', 'AA batteries', 'ব্যাটারি', '2 pcs', 'pack', 'Kitchen & home', 185],
  ['colour-pens', 'Colour pens', 'রঙিন কলম', '12 pcs', 'pack', 'Stationery & toys', 190],
  ['highlighter', 'Highlighter', 'হাইলাইটার', '1 pc', 'piece', 'Stationery & toys', 45],
  ['colouring-book', 'Colouring book', 'রং করার বই', '1 pc', 'piece', 'Stationery & toys', 99],
  ['toy-truck', 'Toy truck', 'খেলনা ট্রাক', '1 pc', 'piece', 'Stationery & toys', 60],
  ['balloons', 'Balloons', 'বেলুন', '1 pack', 'pack', 'Stationery & toys', 99],
];
/** Gross margin over cost, supplier and shelf life (days; null for goods that do not expire) per category. */
const categoryTerms: Partial<Record<Category, { margin: number; supplierId: string; shelfDays: number | null }>> = {
  'Meat & fish': { margin: 0.1, supplierId: 'padma', shelfDays: 3 },
  Vegetables: { margin: 0.2, supplierId: 'greenfield', shelfDays: 6 },
  Fruit: { margin: 0.2, supplierId: 'greenfield', shelfDays: 8 },
  'Dairy & eggs': { margin: 0.1, supplierId: 'meadow', shelfDays: 25 },
  'Bakery & snacks': { margin: 0.14, supplierId: 'harvest', shelfDays: 90 },
  Frozen: { margin: 0.14, supplierId: 'frostline', shelfDays: 120 },
  Drinks: { margin: 0.12, supplierId: 'harvest', shelfDays: 180 },
  Staples: { margin: 0.08, supplierId: 'harvest', shelfDays: 240 },
  'Spices & sauces': { margin: 0.15, supplierId: 'harvest', shelfDays: 300 },
  'Baby care': { margin: 0.1, supplierId: 'everyday', shelfDays: 400 },
  'Personal care': { margin: 0.15, supplierId: 'everyday', shelfDays: 600 },
  Cleaning: { margin: 0.15, supplierId: 'everyday', shelfDays: 700 },
  'Pet care': { margin: 0.15, supplierId: 'everyday', shelfDays: 300 },
  'Kitchen & home': { margin: 0.25, supplierId: 'homeline', shelfDays: null },
  'Stationery & toys': { margin: 0.25, supplierId: 'homeline', shelfDays: null },
};
const terms = (c: Category) => categoryTerms[c]!;
const addDays = (days: number) => new Date(Date.parse(DEMO_TODAY) + days * 86_400_000).toISOString().slice(0, 10);

export const products: Product[] = [
  { id: 'rice', name: 'Miniket rice', nameBn: 'চাল', pack: '5 kg', unit: 'bag', category: 'Staples', supplierId: 'harvest' },
  { id: 'dal', name: 'Masoor dal', nameBn: 'মসুর ডাল', pack: '1 kg', unit: 'pack', category: 'Staples', supplierId: 'harvest' },
  { id: 'oil', name: 'Soybean oil', nameBn: 'সয়াবিন তেল', pack: '1 L', unit: 'bottle', category: 'Staples', supplierId: 'harvest' },
  { id: 'condensed', name: 'Condensed milk', nameBn: 'কনডেন্সড মিল্ক', pack: '397 g', unit: 'can', category: 'Staples', supplierId: 'harvest' },
  { id: 'milk', name: 'UHT milk', nameBn: 'দুধ', pack: '1 L', unit: 'pack', category: 'Dairy & eggs', supplierId: 'meadow' },
  { id: 'doi', name: 'Sweet yogurt', nameBn: 'মিষ্টি দই', pack: '500 g', unit: 'cup', category: 'Dairy & eggs', supplierId: 'meadow' },
  { id: 'eggs', name: 'Farm eggs', nameBn: 'ডিম', pack: '12 pcs', unit: 'dozen', category: 'Dairy & eggs', supplierId: 'greenfield' },
  { id: 'bread', name: 'Sliced bread', nameBn: 'পাউরুটি', pack: '400 g', unit: 'loaf', category: 'Bakery & snacks', supplierId: 'morning' },
  { id: 'biscuit', name: 'Butter biscuits', nameBn: 'বিস্কুট', pack: '220 g', unit: 'pack', category: 'Bakery & snacks', supplierId: 'morning' },
  { id: 'tomato', name: 'Tomatoes', nameBn: 'টমেটো', pack: '1 kg', unit: 'kg', category: 'Vegetables', supplierId: 'greenfield' },
  { id: 'potato', name: 'Potatoes', nameBn: 'আলু', pack: '1 kg', unit: 'kg', category: 'Vegetables', supplierId: 'greenfield' },
  { id: 'onion', name: 'Onions', nameBn: 'পেঁয়াজ', pack: '1 kg', unit: 'kg', category: 'Vegetables', supplierId: 'greenfield' },
  { id: 'chili', name: 'Green chillies', nameBn: 'কাঁচা মরিচ', pack: '250 g', unit: 'pack', category: 'Vegetables', supplierId: 'greenfield' },
  { id: 'banana', name: 'Sagor bananas', nameBn: 'সাগর কলা', pack: '12 pcs', unit: 'dozen', category: 'Fruit', supplierId: 'greenfield' },
  { id: 'tea', name: 'Tea leaves', nameBn: 'চা পাতা', pack: '400 g', unit: 'pack', category: 'Drinks', supplierId: 'harvest' },
  { id: 'juice', name: 'Mango drink', nameBn: 'আমের জুস', pack: '250 ml', unit: 'pack', category: 'Drinks', supplierId: 'harvest' },
  ...range.map(([id, name, nameBn, pack, unit, category]) => ({ id, name, nameBn, pack, unit, category, supplierId: terms(category).supplierId })),
];

/** Days of shelf life a batch must have left for the supplier to take it back, by category, then per product. */
const cutoffByCategory: Partial<Record<Category, number>> = {
  'Bakery & snacks': 21, Drinks: 30, Frozen: 30, Staples: 60, 'Spices & sauces': 60, 'Baby care': 90, 'Personal care': 90, Cleaning: 90, 'Pet care': 90,
};
const cutoffByProduct: Record<string, number> = { cake: 7, jam: 60, honey: 60, jelly: 60, milk: 30, 'milk-powder': 90 };
const cutoffs = (supplierId: string, except: string[] = []) => Object.fromEntries(products
  .filter(p => p.supplierId === supplierId && !except.includes(p.id)).map(p => [p.id, cutoffByProduct[p.id] ?? cutoffByCategory[p.category]!]));
const supplies = (supplierId: string) => products.filter(p => p.supplierId === supplierId).map(p => p.id);
/** Nabil Store's suppliers and the return terms of its own agreements with them, as the owner entered them. */
export const seedSuppliers: Supplier[] = [
  { id: 'meadow', name: 'Meadow Dairy', products: supplies('meadow'), returnPolicy: 'Sealed UHT milk may be returned unopened while at least 30 days of shelf life remain, and milk powder while 90 days remain; both are replaced with a fresh batch. Sweet yogurt and other fresh dairy are supplied on final terms.', returnCutoffs: { milk: 30, 'milk-powder': 90 }, returnCredit: 1, source: 'Meadow Dairy trade terms 2026, page 2', attachment: 'meadow-trade-terms-2026.pdf' },
  { id: 'morning', name: 'Morning Bake', products: supplies('morning'), returnPolicy: 'Unsold sliced bread and biscuits are taken back on the next delivery day and replaced with fresh stock at no charge.', returnCutoffs: { bread: null, biscuit: null }, returnCredit: 1, source: 'Morning Bake delivery agreement, page 1', attachment: 'morning-bake-agreement.jpg' },
  { id: 'harvest', name: 'Harvest Line Distributors', products: supplies('harvest'), returnPolicy: 'Unopened packaged goods may be returned for a fresh batch while enough shelf life remains: 7 days for cakes, 21 for snacks, 30 for drinks, 60 for staples, spices, sauces, jam and honey. After that they are sold on final terms.', returnCutoffs: cutoffs('harvest'), returnCredit: 1, source: 'Harvest Line catalogue, Nov 2026, page 14', attachment: 'harvest-line-catalogue-nov-2026.pdf' },
  { id: 'greenfield', name: 'Greenfield Produce', products: supplies('greenfield'), returnPolicy: null, returnCutoffs: {}, returnCredit: 0, source: 'Told by the delivery rep: fresh produce and eggs are not taken back' },
  { id: 'padma', name: 'Padma Fresh Meat & Fish', products: supplies('padma'), returnPolicy: null, returnCutoffs: {}, returnCredit: 0, source: 'Cash on delivery, no return terms' },
  { id: 'frostline', name: 'Frostline Frozen Foods', products: supplies('frostline'), returnPolicy: 'Unopened frozen parathas, singaras, nuggets, sausages and fries kept frozen may be returned while at least 30 days of shelf life remain, against a credit note for 90% of cost. Ice cream is not returnable.', returnCutoffs: cutoffs('frostline', ['icecream']), returnCredit: 0.9, source: 'Frostline supply terms, page 3', attachment: 'frostline-supply-terms.pdf' },
  { id: 'everyday', name: 'Everyday Home & Care Distributors', products: supplies('everyday'), returnPolicy: 'Unopened baby care, personal care, cleaning and pet care stock may be returned while at least 90 days of shelf life remain, against a credit note for 90% of cost.', returnCutoffs: cutoffs('everyday'), returnCredit: 0.9, source: 'Everyday Home & Care returns note, page 1', attachment: 'everyday-returns-note.jpg' },
  { id: 'homeline', name: 'Homeline Wholesale', products: supplies('homeline'), returnPolicy: null, returnCutoffs: {}, returnCredit: 0, source: 'Kitchenware and stationery do not expire, so there is nothing to return' },
];

// salesPerDay is the shop's past markdown history for the product (units a day at 0, 5, 10, 15, 20 and 25% off).
// Each at-risk batch shows one rescue case: markdown clears it, markdown plus a bread take-back, a shop's request
// plus markdown, a request too big to fill, thin margins where the stock that is left is lost, a return window that
// has closed, markdown plus a return for a fresh batch (snacks, and a cake inside its short 7-day window), a return
// alone when even a small markdown would not lift sales, markdown plus a credit note, and all three routes at once.
export const batches: Batch[] = [
  { id: 'b-rice', productId: 'rice', qty: 22, costPrice: 445, price: 460, receivedOn: '2026-11-20', expiresOn: '2027-06-01', expectedSalesBeforeExpiry: 22 },
  { id: 'b-dal', productId: 'dal', qty: 30, costPrice: 118, price: 135, receivedOn: '2026-11-22', expiresOn: '2027-03-10', expectedSalesBeforeExpiry: 30 },
  { id: 'b-oil-old', productId: 'oil', qty: 12, costPrice: 199, price: 204, receivedOn: '2025-12-12', expiresOn: '2026-12-11', expectedSalesBeforeExpiry: 6, salesPerDay: [1, 1.5, 2, 2.5, 3, 3.5] },
  { id: 'b-oil', productId: 'oil', qty: 9, costPrice: 199, price: 204, receivedOn: '2026-11-25', expiresOn: '2027-11-15', expectedSalesBeforeExpiry: 9 },
  { id: 'b-condensed', productId: 'condensed', qty: 100, costPrice: 92, price: 105, receivedOn: '2026-10-30', expiresOn: '2026-12-15', expectedSalesBeforeExpiry: 40, salesPerDay: [4, 5.5, 7, 8, 9, 10] },
  { id: 'b-milk-1', productId: 'milk', qty: 22, costPrice: 123, price: 135, receivedOn: '2026-12-02', expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 6, salesPerDay: [3, 4, 5, 7, 8, 10] },
  { id: 'b-milk-2', productId: 'milk', qty: 24, costPrice: 123, price: 135, receivedOn: '2026-12-04', expiresOn: '2026-12-19', expectedSalesBeforeExpiry: 24 },
  { id: 'b-doi', productId: 'doi', qty: 14, costPrice: 132, price: 150, receivedOn: '2026-12-01', expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 4, salesPerDay: [2, 4, 7, 8, 9, 10] },
  { id: 'b-eggs', productId: 'eggs', qty: 11, costPrice: 120, price: 140, receivedOn: '2026-12-03', expiresOn: '2026-12-18', expectedSalesBeforeExpiry: 11 },
  { id: 'b-bread', productId: 'bread', qty: 16, costPrice: 56, price: 65, receivedOn: '2026-12-03', expiresOn: '2026-12-06', expectedSalesBeforeExpiry: 7, salesPerDay: [7, 8, 10, 12, 14, 16] },
  { id: 'b-biscuit', productId: 'biscuit', qty: 40, costPrice: 56, price: 65, receivedOn: '2026-11-15', expiresOn: '2026-12-14', expectedSalesBeforeExpiry: 22, salesPerDay: [2.4, 2.8, 3.3, 3.8, 4.3, 4.8] },
  { id: 'b-tomato', productId: 'tomato', qty: 15, costPrice: 108, price: 130, receivedOn: '2026-12-04', expiresOn: '2026-12-08', expectedSalesBeforeExpiry: 9, salesPerDay: [3, 3.5, 4, 5, 6, 7] },
  { id: 'b-potato', productId: 'potato', qty: 60, costPrice: 25, price: 30, receivedOn: '2026-12-01', expiresOn: '2026-12-30', expectedSalesBeforeExpiry: 60 },
  { id: 'b-onion', productId: 'onion', qty: 38, costPrice: 50, price: 60, receivedOn: '2026-12-01', expiresOn: '2026-12-26', expectedSalesBeforeExpiry: 38 },
  { id: 'b-chili', productId: 'chili', qty: 12, costPrice: 37, price: 45, receivedOn: '2026-12-04', expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 10, salesPerDay: [5, 6, 7, 8, 9, 10] },
  { id: 'b-banana', productId: 'banana', qty: 10, costPrice: 125, price: 150, receivedOn: '2026-12-03', expiresOn: '2026-12-08', expectedSalesBeforeExpiry: 7, salesPerDay: [2.3, 3.3, 3.8, 4.3, 4.8, 5.3] },
  { id: 'b-tea', productId: 'tea', qty: 20, costPrice: 205, price: 230, receivedOn: '2026-11-10', expiresOn: '2027-08-01', expectedSalesBeforeExpiry: 20 },
  { id: 'b-juice', productId: 'juice', qty: 48, costPrice: 26, price: 30, receivedOn: '2026-11-18', expiresOn: '2026-12-20', expectedSalesBeforeExpiry: 30, salesPerDay: [2, 2.2, 2.4, 2.6, 2.8, 3] },
  { id: 'b-chips-old', productId: 'chips', qty: 60, costPrice: 35, price: 40, receivedOn: '2026-09-01', expiresOn: '2027-01-01', expectedSalesBeforeExpiry: 30, salesPerDay: [1.1, 1.3, 1.5, 1.7, 1.9, 2.1] },
  { id: 'b-nuggets-old', productId: 'nuggets', qty: 30, costPrice: 193, price: 220, receivedOn: '2026-08-10', expiresOn: '2027-01-19', expectedSalesBeforeExpiry: 18, salesPerDay: [0.6, 0.7, 0.8, 0.9, 1, 1.1] },
  { id: 'b-cake-old', productId: 'cake', qty: 10, costPrice: 316, price: 360, receivedOn: '2026-11-15', expiresOn: '2026-12-15', expectedSalesBeforeExpiry: 6, salesPerDay: [0.6, 0.7, 0.8, 0.9, 1, 1.1] },
  { id: 'b-mustard-old', productId: 'mustard-oil', qty: 18, costPrice: 181, price: 195, receivedOn: '2026-03-01', expiresOn: '2027-02-20', expectedSalesBeforeExpiry: 8, salesPerDay: [0.1, 0.1, 0.12, 0.15, 0.2, 0.25] },
  { id: 'b-shampoo-old', productId: 'shampoo', qty: 24, costPrice: 235, price: 270, receivedOn: '2025-04-01', expiresOn: '2027-04-01', expectedSalesBeforeExpiry: 10, salesPerDay: [0.09, 0.1, 0.12, 0.14, 0.16, 0.18] },
  // The wider range sells through before expiry; stock levels vary so inventory shows a spread.
  ...range.map(([id, , , , , category, price], i) => {
    const { margin, shelfDays } = terms(category);
    const qty = 6 + ((i * 7) % 30);
    return { id: `b-${id}`, productId: id, qty, costPrice: Math.round(price / (1 + margin)), price, receivedOn: addDays(-1 - (i % 4)), expiresOn: shelfDays === null ? NO_EXPIRY : addDays(shelfDays), expectedSalesBeforeExpiry: qty };
  }),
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
  rice: { nabil: 460, shapla: 455, karim: 470, bhaibhai: 465 },
  dal: { nabil: 135, shapla: 140, karim: 130, bhaibhai: 138 },
  oil: { nabil: 204, shapla: 204, karim: 199, bhaibhai: null },
  condensed: { nabil: 105, shapla: 105, karim: null, bhaibhai: 100 },
  milk: { nabil: 135, shapla: 140, karim: 135, bhaibhai: 130 },
  doi: { nabil: 150, shapla: null, karim: 150, bhaibhai: 145 },
  eggs: { nabil: 140, shapla: 135, karim: 145, bhaibhai: 138 },
  bread: { nabil: 65, shapla: 65, karim: 70, bhaibhai: 60 },
  biscuit: { nabil: 65, shapla: 70, karim: 65, bhaibhai: 68 },
  tomato: { nabil: 130, shapla: 125, karim: 140, bhaibhai: 135 },
  potato: { nabil: 30, shapla: 28, karim: 32, bhaibhai: 30 },
  onion: { nabil: 60, shapla: 58, karim: 62, bhaibhai: 60 },
  chili: { nabil: 45, shapla: 40, karim: 45, bhaibhai: null },
  banana: { nabil: 150, shapla: 145, karim: 155, bhaibhai: 148 },
  tea: { nabil: 230, shapla: 235, karim: 225, bhaibhai: 232 },
  juice: { nabil: 30, shapla: 30, karim: 32, bhaibhai: 28 },
  // Other shops price the wider range a few percent either side of ours, a different shop cheapest each time;
  // Bhai Bhai does not stock every fifth item.
  ...Object.fromEntries(range.map(([id, , , , , , price], i) => {
    const [shapla, karim, bhaibhai] = [[-2, 3, 1], [3, -2, 1], [1, 2, -3], [2, -1, 3]][i % 4].map(pct => Math.round(price * (100 + pct) / 100));
    return [id, { nabil: price, shapla, karim, bhaibhai: i % 5 === 2 ? null : bhaibhai }];
  })),
};

export const nearbyRequests: NearbyRequest[] = [
  { id: 'nr-1', shopId: 'shapla', productId: 'condensed', quantity: 30 },
  { id: 'nr-2', shopId: 'karim', productId: 'milk', quantity: 8 },
  { id: 'nr-3', shopId: 'bhaibhai', productId: 'biscuit', quantity: 15 },
  { id: 'nr-4', shopId: 'karim', productId: 'juice', quantity: 12 },
  // More than our spare stock: shown, but cannot be accepted.
  { id: 'nr-5', shopId: 'bhaibhai', productId: 'doi', quantity: 15 },
  { id: 'nr-6', shopId: 'karim', productId: 'tomato', quantity: 10 },
  { id: 'nr-9', shopId: 'shapla', productId: 'shampoo', quantity: 6 },
  // Turned down: stock we need ourselves.
  { id: 'nr-7', shopId: 'shapla', productId: 'rice', quantity: 5, status: 'declined' },
  { id: 'nr-8', shopId: 'bhaibhai', productId: 'oil', quantity: 4, status: 'declined' },
];

/** FreshDeal offers before any change in this browser: one live, one draft, one live with a new draft waiting. */
export const seedOffers: Offers = { 'b-doi': { published: 10 }, 'b-condensed': { draft: 10 }, 'b-chili': { published: 5, draft: 10 } };
/** A request Nabil Store already accepted, before any change in this browser. */
export const seedTransfers: TransferDraft[] = [{ id: 'b-biscuit:nr-3', batchId: 'b-biscuit', shopId: 'bhaibhai', productName: 'Butter biscuits', quantity: 15, unitPrice: 61 }];

/** Requests Nabil Store sent to nearby shops, before any added in this browser. */
export const myStockRequests: StockRequest[] = [
  { id: 'mr-1', productName: 'Tea leaves', unit: 'pack', quantity: 6, status: 'accepted', shopId: 'karim', acceptedQty: 6, unitPrice: 215 },
  { id: 'mr-2', productName: 'Farm eggs', unit: 'dozen', quantity: 5, status: 'accepted', shopId: 'shapla', acceptedQty: 3, unitPrice: 130 },
  { id: 'mr-3', productName: 'Miniket rice', unit: 'bag', quantity: 4, status: 'declined', shopId: 'bhaibhai' },
  { id: 'mr-4', productName: 'Onions', unit: 'kg', quantity: 10, status: 'open' },
  { id: 'mr-5', productName: 'Masoor dal', unit: 'pack', quantity: 6, status: 'open' },
];

export function requestsNearShop(account: Account | null) {
  const profile = account?.shop;
  const area = matchArea(profile?.area);
  const origin = profile?.location ?? (area && areaCenters[area]);
  if (!origin) return [];
  return nearbyRequests.filter(request => request.status !== 'declined').flatMap(request => {
    const shop = shops.find(item => item.id === request.shopId);
    const location = shopLocations[request.shopId];
    if (!shop || !location) return [];
    const distance = distanceKm(origin, location);
    return distance <= searchRadiusKm ? [{ ...request, shop, distance }] : [];
  }).sort((first, second) => first.distance - second.distance);
}

/** Sample rescue offers from other fictional shops, shown to customers beside the retailer's own published deals. */
export const otherDeals: RescueDeal[] = [
  { id: 'd-1', kind: 'freshdeal', productId: 'banana', shopId: 'shapla', price: 120, regular: 145, qty: 6, note: 'Ripe today, best eaten within 2 days', expiresOn: '2026-12-07' },
  { id: 'd-2', kind: 'cancelled-order', productId: 'doi', shopId: 'karim', price: 120, regular: 150, qty: 2, note: 'Cancelled order, sealed and kept chilled. Pick up by 9 pm', expiresOn: '2026-12-07' },
  { id: 'd-3', kind: 'cancelled-order', productId: 'rice', shopId: 'bhaibhai', price: 440, regular: 465, qty: 1, note: 'Cancelled order, unopened bag. Pick up today', expiresOn: '2027-05-20' },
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
  { id: 'S-1048', time: '2:10 pm', items: 'Rice 5 kg, soybean oil', amount: 664, method: 'bKash' },
  { id: 'S-1047', time: '1:42 pm', items: 'Milk ×2, sliced bread', amount: 335, method: 'Cash' },
  { id: 'S-1046', time: '12:15 pm', items: 'Eggs, onions 2 kg, chillies', amount: 305, method: 'Cash' },
  { id: 'S-1045', time: '11:30 am', items: 'Tea leaves, biscuits ×3', amount: 425, method: 'Nagad' },
  { id: 'S-1044', time: '10:05 am', items: 'Weekly groceries (11 items)', amount: 1840, method: 'bKash' },
];

export const ledger: LedgerAccount[] = [
  { id: 'l-1', name: 'Rahim Uddin', phone: '017•• ••• 214', balance: 2450, due: '2026-12-08', lastPayment: '2026-11-28', history: [
    { date: '2026-12-02', kind: 'baki', amount: 1150, note: 'Rice 5 kg, eggs' }, { date: '2026-11-28', kind: 'paid', amount: 500 }, { date: '2026-11-20', kind: 'baki', amount: 1800, note: 'Weekly groceries' }] },
  { id: 'l-2', name: 'Nusrat Jahan', phone: '018•• ••• 590', balance: 1280, due: '2026-12-10', lastPayment: '2026-12-01', history: [
    { date: '2026-12-03', kind: 'baki', amount: 780, note: 'Milk powder' }, { date: '2026-12-01', kind: 'paid', amount: 400 }, { date: '2026-11-22', kind: 'baki', amount: 900, note: 'Oil, dal, sugar' }] },
  { id: 'l-3', name: 'Kamal Hossain', phone: '019•• ••• 033', balance: 3800, due: '2026-11-28', lastPayment: '2026-11-02', history: [
    { date: '2026-11-14', kind: 'baki', amount: 2000, note: 'Rice, oil' }, { date: '2026-11-02', kind: 'paid', amount: 800 }, { date: '2026-10-25', kind: 'baki', amount: 2600, note: 'Monthly groceries' }] },
  { id: 'l-4', name: 'Farhana Akter', phone: '016•• ••• 871', balance: 950, due: '2026-12-12', lastPayment: '2026-12-03', history: [
    { date: '2026-12-03', kind: 'paid', amount: 500 }, { date: '2026-11-26', kind: 'baki', amount: 1450, note: 'Diapers, baby wipes' }] },
  { id: 'l-5', name: 'Shafiq Mia', phone: '015•• ••• 406', balance: 0, due: '—', lastPayment: '2026-12-04', history: [
    { date: '2026-12-04', kind: 'paid', amount: 620 }, { date: '2026-11-27', kind: 'baki', amount: 620, note: 'Tea, biscuits' }] },
];

/** The shop's own notes, kept beside its supplier terms. */
export const knowledgeDocs: KnowledgeDoc[] = [
  { id: 'k-4', title: 'Shop storage guide (team notes)', page: 3, excerpt: 'Keep yogurt and opened milk chilled. Shelve earlier expiry dates in front: first expiring, first out.' },
];
