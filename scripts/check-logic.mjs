// Self-check for src/lib/logic.ts. Run: npm run check:logic (Node 22.18+ strips TypeScript types).
import assert from 'node:assert/strict';
import { accountError, compareBasket, isBdMobile, rescueOptions, returnBy, suggestedDiscount, transferPrice } from '../src/lib/logic.ts';

const batch = (o) => ({ id: 'x', productId: 'p', receivedOn: '2026-12-01', ...o });
const noPolicy = { id: 's', name: 'S', returnPolicy: null, returnCutoffs: {}, returnCredit: 0 };

// The brief's scenario at its 25% markdown: 100 cans, cost 80, price 120, 40 expected sales, a shop asking for 30.
const cans = batch({ qty: 100, costPrice: 80, price: 120, expiresOn: '2026-12-15', expectedSalesBeforeExpiry: 40 });
const plan = rescueOptions(cans, noPolicy, { quantity: 30 }, 10, 25).plan;
assert.deepEqual(plan.map(s => [s.kind, s.units, s.unitValue]), [['transfer', 30, 90], ['freshdeal', 30, 90]]);
assert.equal(plan.reduce((t, s) => t + s.units * s.unitValue, 0), 5400); // brief: BDT 5,400 recovered

// Markdown clears it: the smallest cut that sells every unit, while it stays above cost.
const doi = batch({ qty: 14, costPrice: 132, price: 150, expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 4, salesPerDay: [2, 4, 7, 8, 9, 10] });
assert.equal(suggestedDiscount(doi, 2), 10);
const doiOpts = rescueOptions(doi, noPolicy, { quantity: 15 }, 2); // the request is bigger than the 10 spare
assert.deepEqual(doiOpts.options.map(o => [o.kind, o.block, o.units]), [['transfer', 'short', 0], ['return', 'no-policy', 0], ['freshdeal', null, 10]]);

// Thin margin, no return policy: the request goes first, the deepest above-cost cut (5%) sells 2, 6 are lost.
const milk = batch({ productId: 'milk', qty: 22, costPrice: 123, price: 135, expiresOn: '2026-12-07', expectedSalesBeforeExpiry: 6, salesPerDay: [3, 4, 5, 7, 8, 10] });
const milkOpts = rescueOptions(milk, noPolicy, { quantity: 8 }, 2);
assert.deepEqual(milkOpts.plan.map(s => [s.kind, s.units, s.unitValue]), [['transfer', 8, 129], ['freshdeal', 2, 128]]);
assert.deepEqual([milkOpts.discount, milkOpts.needed, milkOpts.unsold], [5, 15, 6]);

// Markdown above cost sells 3; the bakery's take-back (full cost) covers the rest.
const bread = batch({ productId: 'bread', qty: 16, costPrice: 56, price: 65, expiresOn: '2026-12-06', expectedSalesBeforeExpiry: 7, salesPerDay: [7, 8, 10, 12, 14, 16] });
const bakery = { ...noPolicy, returnCutoffs: { bread: null }, returnCredit: 1 };
assert.deepEqual(rescueOptions(bread, bakery, undefined, 1).plan.map(s => [s.kind, s.units, s.unitValue]), [['freshdeal', 3, 59], ['return', 6, 56]]);

// The return window: staples go back only with 60 days left, snacks with 21, cakes with 7.
const harvest = { ...noPolicy, returnCutoffs: { condensed: 60, chips: 21, cake: 7 }, returnCredit: 1 };
const condensed = batch({ productId: 'condensed', qty: 100, costPrice: 92, price: 105, expiresOn: '2026-12-15', expectedSalesBeforeExpiry: 40, salesPerDay: [4, 5.5, 7, 8, 9, 10] });
assert.equal(rescueOptions(condensed, harvest, undefined, 10).options[1].block, 'window-closed');
const chips = batch({ productId: 'chips', qty: 60, costPrice: 35, price: 40, expiresOn: '2027-01-01', expectedSalesBeforeExpiry: 30, salesPerDay: [1.1, 1.3, 1.5, 1.7, 1.9, 2.1] });
const chipsOpts = rescueOptions(chips, harvest, undefined, 27);
assert.deepEqual(chipsOpts.plan.map(s => [s.kind, s.units, s.unitValue]), [['freshdeal', 11, 36], ['return', 19, 35]]);
assert.equal(chipsOpts.unsold, 0);
assert.equal(returnBy(chips, harvest), '2026-12-11');
assert.equal(returnBy(bread, bakery), null);
assert.equal(returnBy(bread, noPolicy), undefined);
const cake = batch({ productId: 'cake', qty: 10, costPrice: 316, price: 360, expiresOn: '2026-12-15', expectedSalesBeforeExpiry: 6, salesPerDay: [0.6, 0.7, 0.8, 0.9, 1, 1.1] });
assert.deepEqual(rescueOptions(cake, harvest, undefined, 10).plan.map(s => [s.kind, s.units, s.unitValue]), [['freshdeal', 2, 324], ['return', 2, 316]]);

// No markdown above cost lifts sales, so the return takes everything at cost.
const mustard = batch({ productId: 'mustard-oil', qty: 18, costPrice: 181, price: 195, expiresOn: '2027-02-20', expectedSalesBeforeExpiry: 8, salesPerDay: [0.1, 0.1, 0.12, 0.15, 0.2, 0.25] });
assert.deepEqual(rescueOptions(mustard, { ...harvest, returnCutoffs: { 'mustard-oil': 60 } }, undefined, 77).plan.map(s => [s.kind, s.units]), [['return', 10]]);

// A credit note below cost is still recommended for what the above-cost markdown cannot sell.
const frozen = { ...noPolicy, returnCutoffs: { nuggets: 30, shampoo: 90 }, returnCredit: 0.9 };
const nuggets = batch({ productId: 'nuggets', qty: 30, costPrice: 193, price: 220, expiresOn: '2027-01-19', expectedSalesBeforeExpiry: 18, salesPerDay: [0.6, 0.7, 0.8, 0.9, 1, 1.1] });
assert.deepEqual(rescueOptions(nuggets, frozen, undefined, 45).plan.map(s => [s.kind, s.units, s.unitValue]), [['freshdeal', 9, 198], ['return', 3, 174]]);

// All three routes: the shop's request, then the above-cost markdown, then a credit note for the rest.
const shampoo = batch({ productId: 'shampoo', qty: 24, costPrice: 235, price: 270, expiresOn: '2027-04-01', expectedSalesBeforeExpiry: 10, salesPerDay: [0.09, 0.1, 0.12, 0.14, 0.16, 0.18] });
assert.deepEqual(rescueOptions(shampoo, frozen, { quantity: 6 }, 117).plan.map(s => [s.kind, s.units, s.unitValue]), [['transfer', 6, 253], ['freshdeal', 4, 243], ['return', 4, 212]]);

// Even 5% off is below cost: nothing is recommended, the markdown that would clear it is still shown.
const oil = batch({ qty: 12, costPrice: 199, price: 204, expiresOn: '2026-12-11', expectedSalesBeforeExpiry: 6, salesPerDay: [1, 1.5, 2, 2.5, 3, 3.5] });
const oilOpts = rescueOptions(oil, noPolicy, undefined, 6);
assert.deepEqual([oilOpts.plan, oilOpts.discount, oilOpts.unsold, oilOpts.options[2].unitValue], [[], 10, 6, 184]);

// A transfer never costs the asking shop more than halfway to our shelf price.
assert.equal(transferPrice(milk), 129);

// Nothing at risk, nothing planned.
assert.deepEqual(rescueOptions(batch({ qty: 5, costPrice: 1, price: 2, expiresOn: '2027-01-01', expectedSalesBeforeExpiry: 9 }), noPolicy, undefined, 30).plan, []);

// Basket: per-shop totals flag missing items; the split takes each item's cheapest shop.
const prices = { a: { s1: 10, s2: 8 }, b: { s1: 5, s2: null } };
const r = compareBasket({ a: 2, b: 1 }, prices, ['s1', 's2']);
assert.deepEqual(r.quotes, [{ shopId: 's1', total: 25, missing: [] }, { shopId: 's2', total: 16, missing: ['b'] }]);
assert.equal(r.splitTotal, 21);
assert.equal(r.stops, 2);

// Sign-up details: mobile numbers and the shop fields a shop owner must give.
assert.ok(isBdMobile('01712-345678') && isBdMobile('+8801712345678') && isBdMobile('01912 345 678'));
assert.ok(!isBdMobile('0171234567') && !isBdMobile('01212345678') && !isBdMobile('phone'));
const shop = { name: 'Rina Store', type: 'Grocery', area: 'Mirpur', address: 'Road 2', hours: '8 am – 10 pm', licence: 'TRAD/DNCC/012345/2026' };
const owner = { name: 'Rina', email: 'r@x.com', role: 'retailer', phone: '01712345678', shop };
assert.equal(accountError(owner), null);
assert.match(accountError({ ...owner, phone: undefined }), /mobile/);
assert.match(accountError({ ...owner, shop: { ...shop, address: ' ' } }), /address/);
assert.match(accountError({ ...owner, shop: { ...shop, hours: '' } }), /hours/);
assert.match(accountError({ ...owner, shop: { ...shop, licence: ' ' } }), /licence/);
assert.equal(accountError({ name: 'Sadia', email: 's@x.com', role: 'customer' }), null);
assert.match(accountError({ name: 'Sadia', email: 's@x.com', role: 'customer', phone: '123' }), /11-digit/);

console.log('logic checks passed');
