# ShodAI

**Aethermind 2026 · Daily Goods (FMCG) & Retail · Round 1 prototype**

**Live demo:** [shodai-five.vercel.app](https://shodai-five.vercel.app/)

## Project overview

ShodAI helps neighbourhood grocers and super shops in Bangladesh manage expiry and surplus stock, and helps shoppers find more affordable groceries nearby. Shop owners record stock by batch, record sales and review demand forecasts (sample data in this prototype) and expiry risks. They can offer surplus to another shop through **StockBridge**, publish a discount through **FreshDeal**, or return stock to a supplier. Return suggestions come only from the return terms the owner has entered for each supplier in the **Knowledge hub**, so ShodAI never assumes a supplier policy. **Smart Baki** keeps the shop's customer credit book: baki can be added when recording a sale, each customer has a history, and a Bangla reminder can be previewed. **ShodAI 360**, the built-in assistant, answers questions about the shop or the shopper's groceries in English or Bangla and politely declines unrelated questions. Shoppers can compare basket prices, find nearby shops, reserve deals and get a checklist for whether a pack looks genuine. Shoppers can also order home delivery: ShodAI sends each job to the nearest free rider by street distance to the shop, and the shopper, the shop and any shop waiting on a StockBridge transfer can follow the rider live. The interface works in English and Bangla.

## Tech stack

This repository holds only the static Round 1 frontend. Following the competition rules, backend, database and AI code will be written from 11 December 2026, in the build phase.

| Layer | Round 1 prototype | Planned functional build |
|---|---|---|
| Frontend | Next.js 16 App Router with static export, React 19, TypeScript, Tailwind CSS 4, Lucide React | Next.js frontend on Vercel |
| Backend and data | Browser state, sample data, `localStorage` and `sessionStorage` | Python FastAPI modular monolith with REST/JSON, Supabase PostgreSQL, Auth and Storage. Supabase Realtime and HTTP streaming/SSE where needed. |
| AI assistant and Knowledge Hub | ShodAI 360, a scripted Bangla/English assistant that answers from the prototype's data, plus supplier terms entered by the shop owner | Gemini Flash with function calling. **Agentic RAG** for supplier and storage documents using Gemini Embedding and pgvector, followed by hybrid retrieval with PostgreSQL full-text search and Reciprocal Rank Fusion. Answers cite the source document and page. |
| Forecasting and matching | Sample forecasts and browser-side rescue and basket calculations | Python with Pandas, NumPy and scikit-learn. Evaluate XGBoost against a moving-average baseline. Use OR-Tools if the matching constraints warrant it. |
| Deployment | Static frontend | One GitHub repository with separately deployed frontend and backend. Vercel for the frontend, Railway for FastAPI, and managed Supabase. |

## Run and try the prototype

Open the [live demo](https://shodai-five.vercel.app/), or run it locally with **Node.js 22.18+** and npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000). On either site, go to **Sign in**, select a role under **Quick access**, then submit the prefilled form. Use the language switch in the header to change between English and Bangla.

| Role | Demo email | What to try |
|---|---|---|
| Shop owner | `nabil@shodai.local` | Open **Inventory** to see stock by batch and record a sale, **Retail Rescue** to review an expiry-risk plan, and **FreshDeal** to publish a sample discount. Add a supplier's return terms in **Knowledge hub** and see Retail Rescue follow them. Record a sale on baki and open the customer in **Smart Baki**. In **Orders**, see which rider ShodAI matched to each delivery and follow them on the map. Ask **ShodAI 360** what to restock. |
| Shopper | `sadia@shodai.local` | Compare a basket, check **Nearby**, find the published discount under **Rescue deals**, or check a pack under **Authenticity**. At checkout, choose home delivery, drop a pin for the address and pick a payment option. Track the rider under **My orders**, where the 4-digit handover code is shown. |
| Rider | `rafiq@shodai.local` | Go online, accept a pickup request within 45 seconds (otherwise it moves to the next nearest rider), mark the order collected, then finish the delivery with the receiver's 4-digit code. |

The shared demo password is `ShodAIDemo!`. The inventory demo uses **5 December 2026** as its reference date.

To see a full delivery, open three tabs in the same browser and sign in as a different role in each. Demo data is shared across tabs, so an order placed by the shopper appears for the shop owner, and the rider's position updates in every tab. Riders move on a sample neighbourhood map at demo speed, so a trip takes a minute or two. **Orders → Restart the delivery demo** restores the sample deliveries.

To run the project checks:

```sh
npm run typecheck
npm run check:logic
npm run build
```

## AI, API and library disclosures

- **AI-assisted development and assets.** Anthropic Claude Code and OpenAI Codex assisted with frontend development. The team used the Hallmark design skill for the frontend theme. OpenAI image generation was used for the product photos. The assistant shown in the prototype uses scripted responses.
- **APIs and integrations.** The prototype uses browser geolocation when the shopper selects **Use my location** and opens Google Maps through a link. Delivery tracking, rider location, checkout, payments, SMS reminders and product authenticity checks are simulated. The bKash, Nagad, Visa and Mastercard marks at checkout are simple placeholders drawn in brand colours, not official logo files, and no payment is processed. Supabase, Gemini, PDF retrieval and embedded map integrations are planned. Running the prototype requires no service API keys.
- **Libraries and fonts.** The app uses these open-source libraries: Next.js, React, Tailwind CSS, Lucide React icons and TypeScript. Versions are listed in [package.json](package.json), with the dependency tree pinned in [package-lock.json](package-lock.json). Instrument Serif, Manrope, Hind Siliguri and Galada are loaded via `next/font` from Google Fonts.
- **Prototype data and photography.** Sample shops, people, riders, orders, sales histories and forecasts are fictional. Sample shelf prices are informed by Chaldal and Shwapno listings, with no live price feed. The landing page credits its Wikimedia Commons photos, with per-image sources and licences recorded in [src/lib/photos.ts](src/lib/photos.ts).
- **Pitch video.** The pitch video was made with HyperFrames and CapCut. The voiceover is recorded by a team member. Music: "Cinematic Documentary Ambient" by UNIVERSFIELD ([Freesound](https://freesound.org/people/UNIVERSFIELD/sounds/711635)), licensed CC BY 4.0. Sound effects come from the HyperFrames sound library.

## Team

**Team F0UR04** (AM26-0560), Department of Computer Science and Engineering, Ahsanullah University of Science and Technology:

- Easteak Ahmed (team lead)
- Rifa Rafia Tarin
- Mirazum Munira Mahi
- Naima Sultana

## License

[MIT](LICENSE). Photos from Wikimedia Commons keep their own licences, listed in [src/lib/photos.ts](src/lib/photos.ts).
