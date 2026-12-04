# Verification (frontend-v2, 4 Dec 2026)

## Passed

- `npm run typecheck`: TypeScript strict, no errors.
- `npm run check:logic`: all checks pass. They cover:
  - the brief's condensed-milk example (transfer 30, markdown 30, ৳5,400);
  - milk split between a transfer and a supplier return;
  - an empty plan when nothing is at risk;
  - basket totals, missing items and the cheapest split.
- `npm run build`: production static export of all 17 routes.
- Hallmark sloplint (static) on `globals.css` and the landing page: 0 FAIL.
- Hallmark sloplint (rendered) on `/` and `/signin`: 0 FAIL after fixes. The fixes were contrast on pink labels, the one-idea-per-screen word count, and footer wrapping at 320px.
  - One reflex is waived on record: accent area over 8%, because the lime price tag is the hero object.

## Checked by hand in a browser

**Desktop (1280 × 800):**

- the landing page and its sticker toggle;
- the markdown slider;
- sign-in with both sample accounts;
- Today, StockMind, Smart Baki and the Knowledge hub;
- a copilot answer with its citation;
- FreshDeal publish;
- Rescue deals, Compare, the basket dialog, Nearby and Authenticity.

**Cross-role flow:** a markdown published as the shop owner shows on the shopper's Rescue deals in the same browser.

**Phone (375 × 812):**

- the landing page, Discover, Compare, Nearby, Today and FreshDeal;
- no horizontal page overflow. Wide tables scroll inside their own box.

**Reduced motion:** a global `prefers-reduced-motion` rule shortens every animation and transition.

**Console:** no errors on fresh page loads.

## Not verified

- Screen readers (only the markup was reviewed: labels, `aria-pressed`, native `<dialog>`).
- Safari and Firefox (tested in Chromium only).
- The Vercel deployment.
- Rendered lint on signed-in screens, because the lint browser has no session.
- Every dialog at phone width.
