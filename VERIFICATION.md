# Verification

- TypeScript strict checking passed.
- Next.js production build passed with static export enabled.
- A DOM integration check passed for the homepage, both demo sign-ins, role navigation, sign-out, registration, and signing back in with a registered account.
- A server-free preview is bundled from the same React source and compiled production CSS.
- The package lock was generated offline against locally installed packages.
- Browser QA could not run: the development server started successfully, but this environment denied local socket access and the in-app browser timed out. The in-app browser also could not open the local artifact. No visual, responsive, or end-to-end browser verification is claimed.
- Photography uses real Unsplash source URLs. Local downloads were blocked by DNS restrictions. The hero was found through online image search; remaining product photographs require visual review. Internet is needed for photos and Google Fonts.

## Suggested manual review

1. Open `Retail360-preview.html` directly in Chrome or Edge.
2. Sign in with the retailer demo account and check the dashboard at desktop and mobile widths.
3. In Inventory, type a multi-character search, filter a category, add a product, and export the sample CSV.
4. Record a sample sale and confirm its inventory quantity decreases.
5. Draft a FreshDeal and a StockBridge transfer; confirm no external action occurs.
6. Settle a sample Baki entry and check the outstanding balance changes.
7. Sign out and sign in with the customer demo account. Search products, open details, favorite products, and add items to the basket.
8. Add a FreshDeal and check that its discounted unit price is included in the basket total.
9. Compare the same basket across the fictional shops.
10. Open the assistant, ask about stock, then change to Bangla and ask about offers.
11. Upload a packaging image and confirm the result is labeled simulated.
12. Refresh to confirm workspace changes reset while the account stays signed in for the tab session.
