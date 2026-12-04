# Retail360 AI: frontend v2 (static demo)

Retail360 AI helps neighbourhood grocery shops in Bangladesh stop near-expiry stock from going to waste, and lets budget shoppers nearby buy it for less. The loop is **Predict → Prevent → Redistribute → Recover**.

This branch (`frontend-v2`) is a second, independent frontend for the Aethermind 2026 preliminary round (Daily Goods (FMCG) and Retail). It keeps the features and workflow of the first demo on `main` but is a new build. Every screen runs on sample data in the browser. As the rulebook requires before 11 Dec 2026, there is no backend, database, API integration or AI model.

## Run

```powershell
npm install
npm run dev
```

Open http://localhost:3000.

```powershell
npm run typecheck
npm run check:logic
npm run build
```

- `check:logic` runs assert-based checks on the rescue and basket arithmetic in `src/lib/logic.ts`. One case is the brief's condensed-milk example, which recovers ৳5,400.
- `build` writes a static export to `.next-retail360/` (the `distDir` in `next.config.mjs`), which can be served by any static host.

## Try it

| Account | Email | Opens |
|---|---|---|
| Shop owner (Nabil Ahmed, Nabil Store) | `nabil@retail360.local` | `/retailer` |
| Shopper (Sadia Rahman) | `sadia@retail360.local` | `/shop` |

The landing page (`/`) leads to sign-in and sign-up (`/signin`). Pick either account under **Quick access** on the sign-in page; it fills in the email and the shared password (`Retail360Demo!`). You can also create an account with any email and a password of 8 or more characters. A shop owner also gives a mobile number, the shop's name, type (grocery, pharmacy, super shop, general store), area and street address; opening hours and a trade licence number are optional. Both sides have a **Profile** page to edit these details. Accounts live only in this browser, and every shop account sees the same sample stock.

The demo day is fixed at **Saturday 5 Dec 2026** so the numbers repeat.

A good path through the demo:

1. **Shop owner → Today.** 137 units could expire unsold.
2. **Retail Rescue.** Condensed milk: 100 in the batch, 40 expected sales, 60 at risk. The plan sends 30 to Shapla Store, which asked for them, and marks the other 30 down. It recovers ৳5,400.
3. **FreshDeal.** Approve a markdown. The pink sticker lands on the batch.
4. Sign out, then sign in as the **shopper → Rescue deals**. The same markdown is listed with its expiry date. Reserve one and open the basket.
5. **Compare** a basket across four shops, and **Ask the copilot** a question in English or Bangla.

## Screens

**Shop owner (`/retailer`)**

- Today
- Inventory: batches, search in English or Bangla, add product, record a sale, CSV export.
- Sales
- StockMind: 14-day forecast and reorder size.
- Retail Rescue
- FreshDeal
- StockBridge: nearby shops' requests and yours.
- Smart Baki: credit khata, Bangla reminder preview, partial payments.
- Knowledge hub: supplier terms with page citations.

**Shopper (`/shop`)**

- Discover
- Compare: one basket priced at each shop, plus the cheapest split.
- Rescue deals: FreshDeal markdowns and cancelled-order rescue.
- Nearby: sketch map.
- Authenticity: label photo checklist.
- Basket, with a checkout preview.

**Both sides:** a scripted copilot in English and Bangla. Each reply names the agent tool the real copilot would call.

## Where the backend plugs in

The types in `src/lib/types.ts` follow the data model in our architecture brief:

- products and batches, each batch with its own expiry date;
- shops, suppliers with return policies, offers, stock requests, the credit ledger, and rescue deals.

All sample data sits in one file, `src/lib/mock-data.ts`, and all state in one provider, `src/lib/store.tsx`. After 11 Dec those two files are swapped for calls to the planned FastAPI service (Supabase Postgres with pgvector). The screens stay as they are.

| Screen | Reads / writes today | Planned copilot tool |
|---|---|---|
| Inventory, Today | `products`, `batches`, `recordSale` | `get_inventory` |
| StockMind | `planning` forecasts | `get_demand_forecast` |
| Retail Rescue, FreshDeal | `rescuePlan()`, `offers`, `saveOffer` | `get_expiry_risks` |
| Sales | `salesByDay`, `salesLog` | `get_sales_report` |
| Smart Baki | `ledger`, `recordPayment` | `get_credit_balance` |
| Knowledge hub | `knowledgeDocs` | `search_knowledge_base` |
| Compare | `compareBasket()`, `shopPrices` | `compare_grocery_prices` |

Endpoint paths will be fixed during the build window. None are called here.

## Demo boundaries

- Every shop, person, phone number, price, forecast and document is fictional.
- No password is stored. The two quick-access accounts use one shared password; created accounts accept any password of 8+ characters. Sign-in here is a role switch, not real authentication; Supabase Auth replaces it.
- The interface itself carries no demo labels, so it can be presented as the product. These boundaries are documented here instead.
- Published offers are kept in `localStorage`, so both roles see them in the same browser. The basket, sales and ledger edits reset on reload.
- Nothing is sent anywhere. Reminders, transfers, reservations, payments (Cash, bKash and Nagad are shown) and the authenticity check are all simulated, and each one says so on screen.

## Design

Theme: **Saffron night**.

- **Colours:** porcelain base with espresso for the sidebar, hero and dark bands; one saffron accent; a sage-leaf green for fresh produce and settled states (paid, approved). 1px borders, soft shadows, 8–12px corners. All values live in `src/app/styles/tokens.css`.
- **Product tiles:** typographic Bangla price tags, not product photos.
- **Shop photographs:** five real grocery and super-shop photos from Bangladesh crossfade slowly behind the landing hero and the sign-in panel, under a dark tint so the text stays readable.
- **Signature element:** the markdown sticker a shop owner stamps on an at-risk batch. On the landing page it travels across a small neighbourhood map to the shops nearby.
- **Motion:** the photo crossfade with a slow zoom, a tilted map plane with floating shelf tags in the hero (it follows the mouse a little), a count-up on Today, bars that grow, one scroll reveal. Everything stops under `prefers-reduced-motion`.
- **Fonts:** Instrument Serif for headings, Manrope for the interface, Hind Siliguri for Bangla.

## Tools and AI disclosure

- **Built with:** Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS 4 (layout utilities only), lucide-react icons.
- **Fonts:** Google Fonts via `next/font`, all under the SIL Open Font License.
- **AI coding assistant:** Claude Code (Anthropic) wrote this frontend, guided by the team's brief.
- **Design skill:** the Hallmark design skill set the theme and ran the design lint.
- **No AI-generated images are used.**
- **Photographs** (in `public/photos/`, credited on the landing page too; resized for the web, and the Khulna photo cropped from portrait to landscape; the CC BY-SA ones stay under CC BY-SA 4.0):
  - [Supermarket in Dhaka, November 2017 (03)](https://commons.wikimedia.org/wiki/File:Supermarket_in_Dhaka,_November_2017_03.jpg) by Kritzolina, CC BY-SA 4.0
  - [Supermarket in Dhaka, November 2017 (02)](https://commons.wikimedia.org/wiki/File:Supermarket_in_Dhaka,_November_2017_02.jpg) by Kritzolina, CC BY-SA 4.0
  - [Sundries Merchant](https://commons.wikimedia.org/wiki/File:Sundries_Merchant_(27708842611).jpg) by David Stanley, CC BY 2.0
  - [Naga bazar shopping centre](https://commons.wikimedia.org/wiki/File:Naga_bazar_shopping_centre.jpg) by NagaBazarRajshahi, CC BY-SA 4.0
  - [Grocery shop interior with packaged dry goods, Khulna](https://commons.wikimedia.org/wiki/File:Grocery_shop_interior_with_packaged_dry_goods_Khulna.jpg) by TanvirSdq, CC BY-SA 4.0
- **No external APIs are called.**

## Structure

```text
src/app/page.tsx              Landing page
src/app/signin/               Sign in / create account
src/app/retailer/*            Shop owner workspace (9 screens and a profile)
src/app/shop/*                Shopper side (5 screens and a profile)
src/components/               Shell, dialogs, copilot, chart, offer editor
src/lib/types.ts              Domain types (backend contract)
src/lib/mock-data.ts          All sample data
src/lib/logic.ts              Pure rescue, pricing and basket logic
src/lib/store.tsx             Demo state (session, offers, basket, ledger)
scripts/check-logic.mjs       Logic self-check
```
