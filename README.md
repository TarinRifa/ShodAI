# Retail360 — Frontend prototype

A responsive, frontend-only neighborhood retail concept, built from the supplied Retail360 AI brief. Forest green, ivory surfaces, botanical details, and real Unsplash photography give the workspace a cohesive retail identity.

## Run

```powershell
npm install
npm run dev
```

Open http://localhost:3000. To validate and export static files:

```powershell
npm run typecheck
npm run build
npm run export:preview
```

The production frontend is exported to `out/`. There are no API routes, backend, secrets, or databases.

For a server-free review, double-click `Retail360-preview.html`. It bundles the same React interface, icons, and compiled styles into a single file; photos and fonts still require internet access.

## Explore

- Start on the public homepage. Choose **Sign in** and select either sample account, or create a demo account with a fictional email and choose **Customer** or **Retailer**.
- Sample emails are `retailer@retail360.example` and `customer@retail360.example`. The shared password is `Retail360Demo!`. Sign out to select a different account.
- In **Retail Rescue**, open **Review FreshDeal**, enter a discount, and compare the updated customer price with the regular price. **Save draft** keeps the edit private to the retailer view. **Approve & publish demo** lists the offer in the customer view when you switch accounts in the same browser.
- In **StockBridge**, use **Create stock request** to add a product and quantity to **My Requests**. Requests are stored in this browser per demo retailer account. The nearby retailers’ requests are sample listings.
- **Retailer:** overview, inventory search/category filters, product entry, sample sales, CSV export, StockMind demand illustrations, expiry recovery, FreshDeal drafts, StockBridge transfer drafts, Smart Baki, and supplier knowledge.
- **Shopper:** product discovery, product detail dialogs, favorites, category/search filters, editable basket, sample shop comparison, illustrative nearby-shop map, FreshDeals, and packaging-upload demonstration.
- **Demo copilot:** scripted English and Bangla replies about stock, sales, credit, suppliers, expiry, and savings. No AI service is called. User input does not leave the browser.
- **Mobile:** collapsible navigation, responsive cards and tables, accessible dialog focus trapping, reduced-motion support, and keyboard controls.

## Demo boundaries

Every product, amount, price, shop, forecast, notification, credit indicator, and assistant response is illustrative. Demo account profiles are saved in local browser storage, and sign-in lasts for the browser tab session. The shared password is public, and email verification is simulated. Workspace edits reset on refresh. Orders, payments, reminders, transfers, offers, and packaging checks are local simulations.

The displayed business day is fixed at December 3, 2026 for repeatable demos. Comparisons use the same catalog basket with fixed multipliers for fictional shops, excluding delivery fees. Product photography is illustrative and does not certify a specific product or store.

## Structure

```text
src/app/page.tsx          Main workspace and demo interactions
src/components/public-home.tsx  Homepage and demo account forms
src/app/public-home.css    Homepage and account form styles
src/app/globals.css       Design system and responsive layouts
src/app/layout.tsx        Metadata and root document
src/data/demo.ts          Typed sample catalog, ledger, image sources
IMAGE_CREDITS.md           Photography sources
```

Stack: Next.js App Router, React, TypeScript, Tailwind CSS, Lucide icons. Fonts load from Google Fonts with local fallbacks. Photos load directly from Unsplash and require internet. No shadcn components were needed for this custom interface.

## Review next

Try signing in as a retailer first, then sign out and try the customer account.
