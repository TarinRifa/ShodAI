// Self-check for src/lib/logic.ts. Run: npm run check:logic (Node 22.18+ strips TypeScript types).
import assert from 'node:assert/strict';
import { accountError, atRisk, compareBasket, isBdMobile, rescuePlan } from '../src/lib/logic.ts';

const batch = (o) => ({ id: 'x', productId: 'p', receivedOn: '2026-12-01', ...o });
const noPolicy = { id: 's', name: 'S', returnPolicy: null, returnCovers: [], returnCredit: 0 };

// The brief's scenario: 100 cans, cost 80, price 120, 40 expected sales, a shop asking for 30.
const cans = batch({ qty: 100, costPrice: 80, price: 120, expiresOn: '2026-12-15', expectedSalesBeforeExpiry: 40 });
assert.equal(atRisk(cans), 60);
const plan = rescuePlan(cans, noPolicy, { quantity: 30, shopName: 'Shop' });
assert.deepEqual(plan.map(s => [s.kind, s.units, s.unitValue]), [['transfer', 30, 90], ['freshdeal', 30, 90]]);
assert.equal(plan.reduce((t, s) => t + s.value, 0), 5400); // brief: BDT 5,400 recovered

// A covered supplier return beats a discount when its credit is higher; nothing is counted twice.
const milk = batch({ productId: 'milk', qty: 18, costPrice: 82, price: 100, expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 6 });
const meadow = { ...noPolicy, returnCovers: ['milk'], returnCredit: 1 };
const milkPlan = rescuePlan(milk, meadow, { quantity: 8, shopName: 'Shop' });
assert.deepEqual(milkPlan.map(s => [s.kind, s.units]), [['transfer', 8], ['return', 4]]);
assert.equal(milkPlan.reduce((t, s) => t + s.units, 0), atRisk(milk));

// Nothing at risk, nothing planned.
assert.deepEqual(rescuePlan(batch({ qty: 5, costPrice: 1, price: 2, expiresOn: '2027-01-01', expectedSalesBeforeExpiry: 9 }), noPolicy, undefined), []);

// Basket: per-shop totals flag missing items; the split takes each item's cheapest shop.
const prices = { a: { s1: 10, s2: 8 }, b: { s1: 5, s2: null } };
const r = compareBasket({ a: 2, b: 1 }, prices, ['s1', 's2']);
assert.deepEqual(r.quotes, [{ shopId: 's1', total: 25, missing: [] }, { shopId: 's2', total: 16, missing: ['b'] }]);
assert.equal(r.splitTotal, 21);
assert.equal(r.stops, 2);

// Sign-up details: mobile numbers and the shop fields a shop owner must give.
assert.ok(isBdMobile('01712-345678') && isBdMobile('+8801712345678') && isBdMobile('01912 345 678'));
assert.ok(!isBdMobile('0171234567') && !isBdMobile('01212345678') && !isBdMobile('phone'));
const shop = { name: 'Rina Store', type: 'Grocery', area: 'Mirpur', address: 'Road 2', hours: '', licence: '' };
const owner = { name: 'Rina', email: 'r@x.com', role: 'retailer', phone: '01712345678', shop };
assert.equal(accountError(owner), null);
assert.match(accountError({ ...owner, phone: undefined }), /mobile/);
assert.match(accountError({ ...owner, shop: { ...shop, address: ' ' } }), /address/);
assert.equal(accountError({ name: 'Sadia', email: 's@x.com', role: 'customer' }), null);
assert.match(accountError({ name: 'Sadia', email: 's@x.com', role: 'customer', phone: '123' }), /11-digit/);

console.log('logic checks passed');
